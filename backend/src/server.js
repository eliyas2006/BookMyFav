import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

let server;

async function startServer() {
  try {
    await connectDatabase(env.mongoUri);

    server = app.listen(env.port, env.host, () => {
      console.log(
        `Book My Fav backend listening on http://${env.host}:${env.port} (${env.nodeEnv})`
      );
      console.log(`Allowed CORS origin(s): ${env.corsOrigins.join(', ')}`);
    });
  } catch (error) {
    console.error(`Failed to start Book My Fav backend: ${error.message}`);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down Book My Fav backend...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      console.log('HTTP server closed.');
    }

    await disconnectDatabase();
    console.log('Book My Fav backend stopped cleanly.');
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
