import { Pool, PoolClient } from 'pg';

// Database connection pool
let pool: Pool | null = null;

/**
 * Initialize database connection pool
 */
function initializePool(): Pool {
    if (!pool) {
        const databaseUrl = process.env.DATABASE_URL;

        if (!databaseUrl) {
            throw new Error('DATABASE_URL environment variable is not set');
        }

        pool = new Pool({
            connectionString: databaseUrl,
            max: parseInt(process.env.DATABASE_MAX_CONNECTIONS || '10'),
            idleTimeoutMillis: parseInt(process.env.DATABASE_IDLE_TIMEOUT || '30000'),
            connectionTimeoutMillis: 5000,
            ssl: {
                rejectUnauthorized: false // Required for Neon DB
            }
        });

        // Handle pool errors
        pool.on('error', (err) => {
            console.error('Unexpected error on idle client', err);
        });

        console.log('Database connection pool initialized');
    }

    return pool;
}

/**
 * Get database connection from pool
 */
export async function getDbConnection(): Promise<PoolClient> {
    try {
        const dbPool = initializePool();
        const client = await dbPool.connect();
        return client;
    } catch (error) {
        console.error('Failed to get database connection:', error);
        throw new Error('Database connection failed');
    }
}

/**
 * Execute a database query with automatic connection management
 */
export async function executeQuery<T = any>(
    text: string,
    params?: any[]
): Promise<T[]> {
    let client: PoolClient | null = null;

    try {
        client = await getDbConnection();
        const result = await client.query(text, params);
        return result.rows;
    } catch (error) {
        console.error('Database query failed:', error);
        throw new Error(`Query execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
        if (client) {
            client.release();
        }
    }
}

/**
 * Initialize database schema - creates tables if they don't exist
 */
export async function initializeDatabase(): Promise<void> {
    try {
        await executeQuery(`
      CREATE TABLE IF NOT EXISTS chat_history (
        id SERIAL PRIMARY KEY,
        user_message TEXT NOT NULL,
        ai_response TEXT NOT NULL,
        model_used VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // Create index for better query performance
        await executeQuery(`
      CREATE INDEX IF NOT EXISTS idx_chat_history_created_at 
      ON chat_history(created_at DESC);
    `);

        console.log('Database schema initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database schema:', error);
        throw new Error('Database schema initialization failed');
    }
}
/**
 *
 Interface for chat history record
 */
export interface ChatHistoryRecord {
    id: number;
    user_message: string;
    ai_response: string;
    model_used: string;
    created_at: Date;
}

/**
 * Save a chat exchange to the database
 */
export async function saveChatExchange(
    userMessage: string,
    aiResponse: string,
    modelUsed: string
): Promise<ChatHistoryRecord> {
    try {
        const result = await executeQuery<ChatHistoryRecord>(
            `INSERT INTO chat_history (user_message, ai_response, model_used)
       VALUES ($1, $2, $3)
       RETURNING *`,
            [userMessage, aiResponse, modelUsed]
        );

        if (result.length === 0) {
            throw new Error('Failed to save chat exchange');
        }

        return result[0];
    } catch (error) {
        console.error('Failed to save chat exchange:', error);
        throw new Error('Could not save chat exchange to database');
    }
}

/**
 * Get recent chat history (optional - for future use)
 */
export async function getRecentChatHistory(limit: number = 50): Promise<ChatHistoryRecord[]> {
    try {
        return await executeQuery<ChatHistoryRecord>(
            `SELECT * FROM chat_history 
       ORDER BY created_at DESC 
       LIMIT $1`,
            [limit]
        );
    } catch (error) {
        console.error('Failed to retrieve chat history:', error);
        throw new Error('Could not retrieve chat history from database');
    }
}

/**
 * Test database connection
 */
export async function testDatabaseConnection(): Promise<boolean> {
    try {
        await executeQuery('SELECT 1');
        return true;
    } catch (error) {
        console.error('Database connection test failed:', error);
        return false;
    }
}

/**
 * Gracefully close database connections
 */
export async function closeDatabaseConnections(): Promise<void> {
    if (pool) {
        try {
            await pool.end();
            pool = null;
            console.log('Database connections closed');
        } catch (error) {
            console.error('Error closing database connections:', error);
        }
    }
}