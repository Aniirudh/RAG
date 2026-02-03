import dotenv from 'dotenv';
import { readMockBookings } from './services/data.service.js';
import { ingestBookingsToCSV } from './services/vector.service.js';

dotenv.config();

async function main() {
  try {
    console.log('[SIS-AI] Starting ingestion of mock bookings into CSV vector store...');

    const bookings = await readMockBookings();
    console.log(`[SIS-AI] Loaded ${bookings.length} mock booking records from disk.`);

    const start = Date.now();
    const { ingested } = await ingestBookingsToCSV(bookings);
    const durationMs = Date.now() - start;

    console.log(
      `[SIS-AI] Ingestion complete. Ingested ${ingested} records in ${durationMs} ms.`,
    );
    console.log(`[SIS-AI] Vector data saved to: data/bookings_with_vectors.csv`);
  } catch (err) {
    console.error('[SIS-AI] Ingestion failed:', err);
    process.exitCode = 1;
  }
}

main();

