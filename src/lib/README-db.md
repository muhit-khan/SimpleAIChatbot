# Database Setup

This directory contains the database utilities for the Groq AI Chatbot application.

## Files

- `db.ts` - Main database connection and utility functions
- `init-db.ts` - Database initialization script

## Environment Variables

Make sure to set the following environment variables in your `.env.local` file:

```env
DATABASE_URL=your_neon_database_url_here
DATABASE_MAX_CONNECTIONS=10
DATABASE_IDLE_TIMEOUT=30000
```

## Database Schema

The application uses a single table `chat_history` with the following structure:

```sql
CREATE TABLE chat_history (
  id SERIAL PRIMARY KEY,
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  model_used VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Usage

### Initialize Database

Run the initialization script to create the required tables:

```bash
npm run init-db
```

### Using in Code

```typescript
import { saveChatExchange, getRecentChatHistory } from '@/lib/db';

// Save a chat exchange
await saveChatExchange(userMessage, aiResponse, modelUsed);

// Get recent chat history
const history = await getRecentChatHistory(50);
```

## Error Handling

All database functions include comprehensive error handling and will throw descriptive errors if operations fail. The connection pool automatically handles reconnections and connection management.