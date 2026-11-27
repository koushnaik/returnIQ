import dotenv from 'dotenv';
import app from './app.js';
import { testConnection } from './config/db.js';
import { runMigrations } from './migrations/migrate.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5001;

const startServer = async () => {
  try {
    console.log('🔄 Initializing ReturnIQ backend service...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.warn('⚠️ Warning: Database connection could not be established at startup.');
    } else {
      // Ensure migrations are in place
      await runMigrations().catch((err) => {
        console.warn('⚠️ Migration check note:', err.message);
      });
    }

    const server = app.listen(PORT, () => {
      console.log(`🚀 ReturnIQ Server running on http://localhost:${PORT}`);
    });

    return server;
  } catch (error) {
    console.error('❌ Critical startup failure:', error);
    process.exit(1);
  }
};

startServer();
