#!/usr/bin/env node

/**
 * Database initialization script
 * Run this script to set up the database schema
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { initializeDatabase, testDatabaseConnection, closeDatabaseConnections } from './db';

async function main() {
    console.log('Starting database initialization...');

    try {
        // Test connection first
        console.log('Testing database connection...');
        const isConnected = await testDatabaseConnection();

        if (!isConnected) {
            console.error('❌ Database connection failed');
            process.exit(1);
        }

        console.log('✅ Database connection successful');

        // Initialize schema
        console.log('Initializing database schema...');
        await initializeDatabase();
        console.log('✅ Database schema initialized successfully');

    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    } finally {
        await closeDatabaseConnections();
        console.log('Database initialization complete');
    }
}

// Run if this file is executed directly
if (require.main === module) {
    main().catch(console.error);
}

export { main as initializeDb };