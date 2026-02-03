import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Load environment variables once at startup
dotenv.config();

const { GEMINI_API_KEY } = process.env;

if (!GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is not set. Please configure it in your .env file.');
}

// Core Gemini client used across the app
export const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Embedding and chat models
export const EMBEDDING_MODEL_NAME = 'text-embedding-004';
export const CHAT_MODEL_NAME = 'gemini-flash-latest';

