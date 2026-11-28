import { Pool } from 'pg';

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING;

let pool: Pool | null = null;
let tablesInitialized = false;

export function getPostgresPool(): Pool | null {
  if (!connectionString) return null;
  if (!pool) {
    const isLocalhost = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
    pool = new Pool({
      connectionString,
      ssl: isLocalhost ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 6000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL client:', err);
    });
  }
  return pool;
}

export function isPostgresConfigured(): boolean {
  return !!connectionString;
}

export function getMaskedPostgresUrl(): string {
  if (!connectionString) return '';
  try {
    const parsed = new URL(connectionString);
    return `${parsed.protocol}//${parsed.username}:••••••@${parsed.host}${parsed.pathname}`;
  } catch {
    return 'postgresql://••••••';
  }
}

/**
 * Initializes the required PostgreSQL schema if not exists
 */
export async function initPostgresTables(): Promise<boolean> {
  const p = getPostgresPool();
  if (!p) return false;

  try {
    await p.query(`
      CREATE TABLE IF NOT EXISTS didi_store (
        key VARCHAR(50) PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_didi_store_updated_at ON didi_store (updated_at);
    `);
    tablesInitialized = true;
    return true;
  } catch (err) {
    console.error('Error initializing PostgreSQL tables:', err);
    return false;
  }
}

/**
 * Loads all collections from PostgreSQL
 */
export async function loadDataFromPostgres(): Promise<Record<string, any> | null> {
  const p = getPostgresPool();
  if (!p) return null;

  try {
    if (!tablesInitialized) {
      await initPostgresTables();
    }

    const res = await p.query('SELECT key, data FROM didi_store');
    if (res.rows.length === 0) {
      return null; // Empty table, needs initial seeding
    }

    const result: Record<string, any> = {};
    for (const row of res.rows) {
      result[row.key] = row.data;
    }
    return result;
  } catch (err) {
    console.error('Error loading data from PostgreSQL:', err);
    return null;
  }
}

/**
 * Saves a single key or all data to PostgreSQL
 */
export async function saveCollectionToPostgres(key: string, data: any): Promise<boolean> {
  const p = getPostgresPool();
  if (!p) return false;

  try {
    if (!tablesInitialized) {
      await initPostgresTables();
    }

    await p.query(
      `INSERT INTO didi_store (key, data, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE
       SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
      [key, JSON.stringify(data)]
    );
    return true;
  } catch (err) {
    console.error(`Error saving collection "${key}" to PostgreSQL:`, err);
    return false;
  }
}

/**
 * Saves full DatabaseSchema to PostgreSQL
 */
export async function saveAllToPostgres(schema: Record<string, any>): Promise<boolean> {
  const p = getPostgresPool();
  if (!p) return false;

  try {
    if (!tablesInitialized) {
      await initPostgresTables();
    }

    const client = await p.connect();
    try {
      await client.query('BEGIN');
      for (const [key, val] of Object.entries(schema)) {
        await client.query(
          `INSERT INTO didi_store (key, data, updated_at)
           VALUES ($1, $2, CURRENT_TIMESTAMP)
           ON CONFLICT (key) DO UPDATE
           SET data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
          [key, JSON.stringify(val)]
        );
      }
      await client.query('COMMIT');
      return true;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('Error saving full schema to PostgreSQL:', err);
    return false;
  }
}

/**
 * Tests connection to PostgreSQL
 */
export async function testPostgresConnection(): Promise<{ success: boolean; message: string; version?: string; count?: number }> {
  const p = getPostgresPool();
  if (!p) {
    return {
      success: false,
      message: 'Chưa cấu hình biến môi trường DATABASE_URL hoặc POSTGRES_URL',
    };
  }

  try {
    const res = await p.query('SELECT version(), NOW() as time');
    await initPostgresTables();
    const countRes = await p.query('SELECT COUNT(*) as cnt FROM didi_store');

    return {
      success: true,
      message: 'Kết nối PostgreSQL thành công!',
      version: res.rows[0]?.version?.split(' ')?.[0] + ' ' + res.rows[0]?.version?.split(' ')?.[1],
      count: parseInt(countRes.rows[0]?.cnt || '0', 10),
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Lỗi kết nối PostgreSQL: ${err.message || err}`,
    };
  }
}
