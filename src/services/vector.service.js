import fs from 'fs/promises';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';
import { parse } from 'csv-parse/sync';
import { buildBookingNarrative } from './data.service.js';
import { getEmbeddingForText } from './ai.service.js';

const VECTOR_CSV_PATH = path.resolve(process.cwd(), 'data', 'bookings_with_vectors.csv');

/**
 * Calculate cosine similarity between two vectors
 * @param {number[]} vecA
 * @param {number[]} vecB
 * @returns {number}
 */
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;

  return dotProduct / denominator;
}

/**
 * Parse embedding string from CSV back to array
 * @param {string} embeddingStr
 * @returns {number[]}
 */
function parseEmbedding(embeddingStr) {
  try {
    return JSON.parse(embeddingStr);
  } catch {
    // Fallback: handle string format like "[0.1, 0.2, ...]"
    return embeddingStr
      .replace(/[\[\]]/g, '')
      .split(',')
      .map((x) => parseFloat(x.trim()))
      .filter((x) => !Number.isNaN(x));
  }
}

/**
 * Ingest bookings into CSV with embeddings
 * @param {object[]} bookings
 * @returns {Promise<{ingested: number}>}
 */
export async function ingestBookingsToCSV(bookings) {
  if (!Array.isArray(bookings)) {
    throw new Error('ingestBookingsToCSV: bookings must be an array');
  }

  console.log(`[SIS-AI] Processing ${bookings.length} bookings...`);

  const records = [];

  for (let i = 0; i < bookings.length; i++) {
    const row = bookings[i];
    const narrative = buildBookingNarrative(row);
    
    console.log(`[SIS-AI] Generating embedding ${i + 1}/${bookings.length}...`);
    const embedding = await getEmbeddingForText(narrative);

    records.push({
      id: `booking_${row.invoice_id}`,
      invoice_id: row.invoice_id,
      city: row.city,
      customer_name: row.customer_name,
      category: row.category,
      sport: row.sport,
      total: row.total,
      date: row.date,
      status: row.status,
      narrative: narrative,
      embeddings: JSON.stringify(embedding), // Store as JSON string
    });
  }

  // Define CSV headers
  const csvWriter = createObjectCsvWriter({
    path: VECTOR_CSV_PATH,
    header: [
      { id: 'id', title: 'id' },
      { id: 'invoice_id', title: 'invoice_id' },
      { id: 'city', title: 'city' },
      { id: 'customer_name', title: 'customer_name' },
      { id: 'category', title: 'category' },
      { id: 'sport', title: 'sport' },
      { id: 'total', title: 'total' },
      { id: 'date', title: 'date' },
      { id: 'status', title: 'status' },
      { id: 'narrative', title: 'narrative' },
      { id: 'embeddings', title: 'embeddings' },
    ],
  });

  await csvWriter.writeRecords(records);
  console.log(`[SIS-AI] Successfully wrote ${records.length} records to ${VECTOR_CSV_PATH}`);

  return { ingested: records.length };
}

/**
 * Search bookings using cosine similarity
 * @param {string} query - Natural language query
 * @param {number} topK - Number of results to return
 * @returns {Promise<{documents: string[], metadatas: object[], ids: string[], distances: number[]}>}
 */
export async function searchBookings(query, topK = 10) {
  // Check if CSV exists
  try {
    await fs.access(VECTOR_CSV_PATH);
  } catch {
    throw new Error(
      'Vector CSV file not found. Please run ingestion first: npm run ingest',
    );
  }

  // Read CSV file
  const csvContent = await fs.readFile(VECTOR_CSV_PATH, 'utf8');
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
  });

  if (records.length === 0) {
    return { documents: [], metadatas: [], ids: [], distances: [] };
  }

  // Generate embedding for query
  console.log('[SIS-AI] Generating query embedding...');
  const queryEmbedding = await getEmbeddingForText(query);

  // Calculate similarities
  const similarities = records.map((record) => {
    const recordEmbedding = parseEmbedding(record.embeddings);
    const similarity = cosineSimilarity(queryEmbedding, recordEmbedding);
    return {
      record,
      similarity,
    };
  });

  // Sort by similarity (descending) and take top K
  similarities.sort((a, b) => b.similarity - a.similarity);
  const topResults = similarities.slice(0, topK);

  // Format results to match ChromaDB format
  const documents = topResults.map((r) => r.record.narrative);
  const metadatas = topResults.map((r) => ({
    invoice_id: r.record.invoice_id,
    city: r.record.city,
    customer_name: r.record.customer_name,
    category: r.record.category,
    sport: r.record.sport,
    total: parseFloat(r.record.total) || 0,
    date: r.record.date,
    status: r.record.status,
    narrative: r.record.narrative,
  }));
  const ids = topResults.map((r) => r.record.id);
  // Convert similarity to distance (1 - similarity, so higher similarity = lower distance)
  const distances = topResults.map((r) => 1 - r.similarity);

  return { documents, metadatas, ids, distances };
}

/**
 * Check if vector store is ready (CSV exists and has data)
 * @returns {Promise<boolean>}
 */
export async function checkVectorStoreHealth() {
  try {
    await fs.access(VECTOR_CSV_PATH);
    const csvContent = await fs.readFile(VECTOR_CSV_PATH, 'utf8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
    });
    return records.length > 0;
  } catch {
    return false;
  }
}
