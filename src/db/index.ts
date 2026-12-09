import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createMockDb } from './mock.ts';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
  var _mockDb: ReturnType<typeof createMockDb> | undefined;
}

const hasSqlConfig = Boolean(process.env.SQL_HOST && process.env.SQL_DB_NAME);

export const createPool = () => {
  if (!hasSqlConfig) return null as unknown as Pool;
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();

function initDb() {
  if (hasSqlConfig) {
    return drizzle(pool, { schema });
  }
  if (!global._mockDb) {
    console.warn(
      '[AI Studio] SQL_HOST not configured — using in-memory database store'
    );
    global._mockDb = createMockDb();
  }
  return global._mockDb as unknown as ReturnType<typeof drizzle<typeof schema>>;
}

export const db = initDb();
