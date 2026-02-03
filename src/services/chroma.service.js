import { chromaClient } from '../config/chroma.config.js';
import { buildBookingNarrative } from './data.service.js';
import { getEmbeddingForText } from './ai.service.js';
import { DefaultEmbeddingFunction } from '@chroma-core/default-embed';

const COLLECTION_NAME = 'bookings';

/**
 * Get or create the bookings collection.
 * We use the default embedding function to satisfy ChromaDB's requirements,
 * but we provide our own embeddings directly via Gemini when adding documents.
 */
async function getOrCreateCollection() {
  return chromaClient.getOrCreateCollection({
    name: COLLECTION_NAME,
    metadata: {
      description: 'Sisters in Sweat booking records',
    },
    embeddingFunction: new DefaultEmbeddingFunction(),
  });
}

/**
 * Ingest an array of booking rows into the ChromaDB collection.
 * For each row we:
 *  - Build a natural language narrative
 *  - Generate an embedding with Gemini
 *  - Store the narrative as the document and the full JSON row in metadata
 *
 * @param {object[]} bookings
 * @returns {Promise<{ingested: number}>}
 */
export async function ingestBookingsIntoChroma(bookings) {
  if (!Array.isArray(bookings)) {
    throw new Error('ingestBookingsIntoChroma: bookings must be an array');
  }

  const collection = await getOrCreateCollection();

  let ingested = 0;

  for (const row of bookings) {
    const narrative = buildBookingNarrative(row);
    const embedding = await getEmbeddingForText(narrative);

    const invoiceId = row.invoice_id;
    const id = `booking_${invoiceId}`;

    await collection.add({
      ids: [id],
      embeddings: [embedding],
      documents: [narrative],
      metadatas: [
        {
          ...row,
          narrative,
        },
      ],
    });

    ingested += 1;
  }

  return { ingested };
}

/**
 * Perform a semantic search over the bookings collection.
 *
 * @param {string} query - Natural language query
 * @param {number} [topK=10] - Number of similar documents to retrieve
 * @returns {Promise<{documents: string[], metadatas: object[], ids: string[], distances: number[]}>}
 */
export async function searchBookings(query, topK = 10) {
  const collection = await getOrCreateCollection();
  const queryEmbedding = await getEmbeddingForText(query);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: topK,
  });

  const documents = results.documents?.[0] || [];
  const metadatas = results.metadatas?.[0] || [];
  const ids = results.ids?.[0] || [];
  const distances = results.distances?.[0] || [];

  return { documents, metadatas, ids, distances };
}

/**
 * Lightweight health check for the Chroma backend.
 *
 * @returns {Promise<boolean>}
 */
export async function checkChromaHealth() {
  try {
    await chromaClient.listCollections();
    return true;
  } catch (err) {
    console.error('[SIS-AI] Chroma health check failed:', err.message);
    return false;
  }
}

