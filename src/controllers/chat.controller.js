import { searchBookings, ingestBookingsToCSV } from '../services/vector.service.js';
import { readMockBookings } from '../services/data.service.js';
import { generateAnswerFromContext } from '../services/ai.service.js';
import { checkVectorStoreHealth } from '../services/vector.service.js';

/**
 * POST /api/chat
 * Body: { "query": "user question" }
 */
export async function handleChat(req, res) {
  try {
    const { query } = req.body || {};

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        error: 'Invalid request. Please provide a non-empty "query" string.',
      });
    }

    const trimmedQuery = query.trim();

    // Retrieve relevant booking records using vector similarity search.
    const searchResults = await searchBookings(trimmedQuery, 10);
    const { documents, metadatas } = searchResults;

    if (!metadatas.length) {
      return res.status(200).json({
        answer:
          'I could not find any relevant bookings in the current dataset for this question. ' +
          'Please try a different query or ingest more data.',
        sources: [],
      });
    }

    const answer = await generateAnswerFromContext(trimmedQuery, metadatas);

    const sources = metadatas.map((meta, index) => ({
      invoice_id: meta.invoice_id,
      city: meta.city,
      customer_name: meta.customer_name,
      category: meta.category,
      sport: meta.sport,
      total: meta.total,
      date: meta.date,
      status: meta.status,
      narrative: documents[index],
    }));

    return res.status(200).json({ answer });
  } catch (err) {
    console.error('[SIS-AI] /api/chat error:', err);
    return res.status(500).json({
      error: 'An unexpected error occurred while processing the chat request.',
    });
  }
}

/**
 * POST /api/ingest
 * Development-only endpoint to load mock data into CSV vector store.
 */
export async function handleIngest(req, res) {
  try {
    const bookings = await readMockBookings();
    const stats = await ingestBookingsToCSV(bookings);

    return res.status(200).json({
      message: 'Ingestion completed successfully.',
      ...stats,
    });
  } catch (err) {
    console.error('[SIS-AI] /api/ingest error:', err);
    return res.status(500).json({
      error: 'Failed to ingest data into vector store.',
      details: err.message,
    });
  }
}

/**
 * GET /api/health
 * Basic system health check including vector store status.
 */
export async function handleHealth(req, res) {
  const vectorStoreOk = await checkVectorStoreHealth();

  return res.status(200).json({
    status: 'ok',
    vector_store: vectorStoreOk ? 'ready' : 'not_ready',
    timestamp: new Date().toISOString(),
  });
}

