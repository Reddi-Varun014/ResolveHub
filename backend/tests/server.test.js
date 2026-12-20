import { afterEach, jest } from '@jest/globals';
import { EventEmitter } from 'node:events';

process.env.CLIENT_URL = 'http://localhost:5173';
process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
process.env.NODE_ENV = 'test';

const mockConnectDB = jest.fn();
jest.unstable_mockModule('../src/config/db.js', () => ({
  connectDB: mockConnectDB,
}));

const {
  createShutdownHandler,
  registerShutdownHandlers,
  startServer,
} = await import('../src/server.js');
const { default: app } = await import('../src/app.js');

describe('server startup and shutdown', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('does not connect to MongoDB or start a server when imported', () => {
    expect(mockConnectDB).not.toHaveBeenCalled();
  });

  it('validates the JWT secret before connecting to MongoDB', async () => {
    process.env.MONGODB_URI = 'mongodb://not-used.invalid/resolvehub-test';
    process.env.JWT_SECRET = 'too-short';

    await expect(startServer()).rejects.toThrow(/JWT_SECRET/);
    expect(mockConnectDB).not.toHaveBeenCalled();
  });

  it('connects to MongoDB before listening without opening a real server in tests', async () => {
    process.env.MONGODB_URI = 'mongodb://not-used.invalid/resolvehub-test';
    process.env.JWT_SECRET = 'test-secret-with-sufficient-length';
    process.env.CLIENT_URL = 'http://localhost:5173';
    process.env.PORT = '5200';

    const startupOrder = [];
    mockConnectDB.mockImplementation(async () => {
      startupOrder.push('connect');
    });
    const server = {
      close: jest.fn((callback) => callback()),
      closeAllConnections: jest.fn(),
    };
    const listen = jest.spyOn(app, 'listen').mockImplementation((port, callback) => {
      startupOrder.push(`listen:${port}`);
      callback();
      return server;
    });
    const processOnce = jest.spyOn(process, 'once').mockImplementation(() => process);

    try {
      await expect(startServer()).resolves.toBe(server);
      expect(startupOrder).toEqual(['connect', 'listen:5200']);
      expect(processOnce).toHaveBeenCalledWith('SIGINT', expect.any(Function));
      expect(processOnce).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
    } finally {
      listen.mockRestore();
      processOnce.mockRestore();
    }
  });

  it('closes HTTP before MongoDB and runs shutdown only once', async () => {
    const connection = { close: jest.fn().mockResolvedValue() };
    const server = {
      close: jest.fn((callback) => callback()),
      closeAllConnections: jest.fn(),
    };
    const shutdown = createShutdownHandler(server, { connection });

    const firstShutdown = shutdown('SIGINT');
    const secondShutdown = shutdown('SIGTERM');
    await Promise.all([firstShutdown, secondShutdown]);

    expect(server.close).toHaveBeenCalledTimes(1);
    expect(connection.close).toHaveBeenCalledTimes(1);
    expect(connection.close.mock.invocationCallOrder[0])
      .toBeGreaterThan(server.close.mock.invocationCallOrder[0]);
  });

  it('force-closes connections and sets a failing exit status after the deadline', async () => {
    jest.useFakeTimers();
    const connection = { close: jest.fn().mockResolvedValue() };
    const server = {
      close: jest.fn(),
      closeAllConnections: jest.fn(),
    };
    const processObject = { exitCode: 0 };
    const exitProcess = jest.fn();
    const shutdown = createShutdownHandler(server, {
      connection,
      exitProcess,
      processObject,
      timeoutMs: 100,
      forcedDatabaseCloseTimeoutMs: 20,
    });

    const result = shutdown('SIGTERM');
    const expectedRejection = expect(result).rejects.toThrow(/timed out/i);
    await jest.advanceTimersByTimeAsync(100);
    await expectedRejection;

    expect(server.closeAllConnections).toHaveBeenCalledTimes(1);
    expect(connection.close).toHaveBeenCalledWith(true);
    expect(processObject.exitCode).toBe(1);
    expect(exitProcess).toHaveBeenCalledWith(1);
    expect(jest.getTimerCount()).toBe(0);
    jest.useRealTimers();
  });

  it('registers and removes SIGINT and SIGTERM handlers', () => {
    const processObject = new EventEmitter();
    processObject.exitCode = 0;
    const server = {
      close: jest.fn((callback) => callback()),
      closeAllConnections: jest.fn(),
    };
    const connection = { close: jest.fn().mockResolvedValue() };

    const removeHandlers = registerShutdownHandlers(server, {
      connection,
      processObject,
      exitProcess: jest.fn(),
    });
    expect(processObject.listenerCount('SIGINT')).toBe(1);
    expect(processObject.listenerCount('SIGTERM')).toBe(1);

    removeHandlers();
    expect(processObject.listenerCount('SIGINT')).toBe(0);
    expect(processObject.listenerCount('SIGTERM')).toBe(0);
  });

  it('handles either shutdown signal through the same idempotent handler', async () => {
    const processObject = new EventEmitter();
    processObject.exitCode = 0;
    const server = {
      close: jest.fn((callback) => callback()),
      closeAllConnections: jest.fn(),
    };
    const connection = { close: jest.fn().mockResolvedValue() };
    const removeHandlers = registerShutdownHandlers(server, {
      connection,
      processObject,
      exitProcess: jest.fn(),
    });

    processObject.emit('SIGINT');
    processObject.emit('SIGTERM');
    await new Promise((resolveSignal) => setImmediate(resolveSignal));

    expect(server.close).toHaveBeenCalledTimes(1);
    expect(connection.close).toHaveBeenCalledTimes(1);
    removeHandlers();
  });
});
