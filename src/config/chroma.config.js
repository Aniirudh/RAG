import dotenv from 'dotenv';
import { ChromaClient } from 'chromadb';
import path from 'path';
import { fileURLToPath } from 'url';

// Ensure env is loaded before reading configuration
dotenv.config();

// Directory where ChromaDB persists data on disk.
// Note: For the JavaScript client, persistence is configured on the Chroma server;
// this path is kept in sync via environment configuration and documentation.
export const CHROMA_PERSIST_DIRECTORY =
  process.env.CHROMA_PERSIST_DIRECTORY || './data/chroma_db';

// HTTP endpoint for the Chroma server. Default matches the standard Chroma server.
export const CHROMA_URL = process.env.CHROMA_URL || 'http://localhost:8000';

// Parse URL to extract host and port
const url = new URL(CHROMA_URL);
const CHROMA_HOST = url.hostname;
const CHROMA_PORT = parseInt(url.port || '8000', 10);
const CHROMA_SSL = url.protocol === 'https:';

// Resolve the persist directory relative to the project root for logging/debugging.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const resolvedPersistPath = path.resolve(__dirname, '..', '..', CHROMA_PERSIST_DIRECTORY);

// Single shared Chroma client instance using the newer API
export const chromaClient = new ChromaClient({
  host: CHROMA_HOST,
  port: CHROMA_PORT,
  ssl: CHROMA_SSL,
});

