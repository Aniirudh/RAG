import express from 'express';
import { handleChat, handleHealth, handleIngest } from '../controllers/chat.controller.js';

const router = express.Router();

// Main chat endpoint
router.post('/chat', handleChat);

// Development-only ingestion trigger
router.post('/ingest', handleIngest);

// Basic health check
router.get('/health', handleHealth);

export default router;

