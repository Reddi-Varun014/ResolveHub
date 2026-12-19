import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const requiredEnvironmentVariables = [
  'MONGODB_URI',
  'JWT_SECRET',
  'CLIENT_URL',
];

export async function startServer() {
  const missingVariables = requiredEnvironmentVariables.filter(
    (name) => !process.env[name],
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVariables.join(', ')}`,
    );
  }

  await connectDB();

  const port = Number(process.env.PORT) || 5000;

  return app.listen(port, () => {
    console.log(`ResolveHub API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error(`Failed to start ResolveHub API: ${error.message}`);
  process.exitCode = 1;
});
