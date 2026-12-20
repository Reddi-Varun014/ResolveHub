import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  getClientOrigin,
  validateJwtSecret,
} from './config/runtimeConfig.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;
const FORCED_DATABASE_CLOSE_TIMEOUT_MS = 1_000;

export async function startServer() {
  const missingVariables = ['MONGODB_URI', 'CLIENT_URL'].filter((name) =>
    !process.env[name],
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVariables.join(', ')}`,
    );
  }

  validateJwtSecret(process.env.JWT_SECRET);
  getClientOrigin(process.env.CLIENT_URL);
  await connectDB();

  const port = Number(process.env.PORT) || 5000;

  const server = app.listen(port, () => {
    console.log(`ResolveHub API listening on port ${port}`);
  });
  registerShutdownHandlers(server);
  return server;
}

function closeHttpServer(server) {
  return new Promise((resolveClose, rejectClose) => {
    server.close((error) => {
      if (error) {
        rejectClose(error);
        return;
      }
      resolveClose();
    });
  });
}

function waitForTimeout(timeoutMs) {
  let timeoutId;
  const promise = new Promise((resolveTimeout) => {
    timeoutId = setTimeout(resolveTimeout, timeoutMs);
    timeoutId.unref?.();
  });
  return { promise, clear: () => clearTimeout(timeoutId) };
}

export function createShutdownHandler(server, {
  connection = mongoose.connection,
  timeoutMs = SHUTDOWN_TIMEOUT_MS,
  forcedDatabaseCloseTimeoutMs = FORCED_DATABASE_CLOSE_TIMEOUT_MS,
  processObject = process,
  exitProcess = (code) => process.exit(code),
} = {}) {
  let shutdownPromise;

  return (signal) => {
    if (shutdownPromise) return shutdownPromise;

    let timeoutId;
    const deadline = new Promise((resolveDeadline, rejectDeadline) => {
      timeoutId = setTimeout(() => {
        rejectDeadline(new Error(`Graceful shutdown timed out after ${timeoutMs}ms.`));
      }, timeoutMs);
      timeoutId.unref?.();
    });

    const gracefulShutdown = (async () => {
      console.log(`Received ${signal}; closing the HTTP server.`);
      await closeHttpServer(server);
      await connection.close();
    })();

    shutdownPromise = Promise.race([gracefulShutdown, deadline])
      .catch(async (error) => {
        processObject.exitCode = 1;
        server.closeAllConnections?.();
        console.error(`Graceful shutdown failed: ${error.message}`);

        const forcedCloseDeadline = waitForTimeout(forcedDatabaseCloseTimeoutMs);
        try {
          await Promise.race([
            connection.close(true),
            forcedCloseDeadline.promise,
          ]);
        } catch (closeError) {
          console.error(`Forced database shutdown failed: ${closeError.message}`);
        } finally {
          forcedCloseDeadline.clear();
        }

        exitProcess(1);
        throw error;
      })
      .finally(() => {
        clearTimeout(timeoutId);
      });

    return shutdownPromise;
  };
}

export function registerShutdownHandlers(server, options = {}) {
  const shutdown = createShutdownHandler(server, options);
  const processObject = options.processObject || process;
  const handleSignal = (signal) => {
    shutdown(signal).catch(() => {});
  };
  const onInterrupt = () => handleSignal('SIGINT');
  const onTerminate = () => handleSignal('SIGTERM');

  processObject.once('SIGINT', onInterrupt);
  processObject.once('SIGTERM', onTerminate);

  return () => {
    processObject.removeListener('SIGINT', onInterrupt);
    processObject.removeListener('SIGTERM', onTerminate);
  };
}

function isDirectExecution() {
  return process.argv[1]
    && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
}

if (isDirectExecution()) {
  startServer().catch((error) => {
    console.error(`Failed to start ResolveHub API: ${error.message}`);
    process.exitCode = 1;
  });
}
