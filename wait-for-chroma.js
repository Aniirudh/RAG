/**
 * Simple script to wait for ChromaDB to be ready before running ingestion
 */
import { chromaClient } from './src/config/chroma.config.js';

const MAX_RETRIES = 30;
const RETRY_DELAY_MS = 1000;

async function waitForChroma() {
  console.log('[SIS-AI] Waiting for ChromaDB to be ready...');
  
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      // Try to list collections as a health check
      await chromaClient.listCollections();
      console.log('\n[SIS-AI] ChromaDB is ready!');
      return true;
    } catch (err) {
      if (i < MAX_RETRIES - 1) {
        process.stdout.write(`\r[SIS-AI] Attempt ${i + 1}/${MAX_RETRIES}...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
      } else {
        console.error('\n[SIS-AI] ChromaDB failed to start after', MAX_RETRIES, 'attempts');
        console.error('[SIS-AI] Make sure ChromaDB is running: npm run chroma:up');
        return false;
      }
    }
  }
  
  return false;
}

waitForChroma().then(ready => {
  process.exit(ready ? 0 : 1);
});
