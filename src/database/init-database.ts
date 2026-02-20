import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Initialize database - creates the database if it doesn't exist
 */
export async function initializeDatabase(): Promise<void> {
  const dbName = process.env.DB_NAME || 'polyclinique';
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || 'postgres';
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = parseInt(process.env.DB_PORT || '5432', 10);

  // Connect to default 'postgres' database to check/create our database
  const client = new Client({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    database: 'postgres', // Connect to default database first
  });

  try {
    await client.connect();
    console.log(`[Database] Connected to PostgreSQL server`);

    // Check if database exists
    const result = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (result.rowCount === 0) {
      // Database doesn't exist, create it
      console.log(`[Database] Database "${dbName}" does not exist. Creating...`);
      
      // Note: Database names can't be parameterized, but we validate it
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(dbName)) {
        throw new Error(`Invalid database name: ${dbName}`);
      }
      
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`[Database] Database "${dbName}" created successfully!`);

      // Create UUID extension in the new database
      const newDbClient = new Client({
        host: dbHost,
        port: dbPort,
        user: dbUser,
        password: dbPassword,
        database: dbName,
      });

      try {
        await newDbClient.connect();
        await newDbClient.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
        console.log(`[Database] UUID extension enabled`);
      } finally {
        await newDbClient.end();
      }
    } else {
      console.log(`[Database] Database "${dbName}" already exists`);
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[Database] Error initializing database:`, errorMessage);
    throw error;
  } finally {
    await client.end();
  }
}

// Run if called directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('[Database] Initialization complete');
      process.exit(0);
    })
    .catch((error) => {
      console.error('[Database] Initialization failed:', error);
      process.exit(1);
    });
}
