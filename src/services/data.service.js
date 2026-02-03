import fs from 'fs/promises';
import path from 'path';

/**
 * Path helper for the mock bookings JSON file.
 * We resolve from the current working directory so it works
 * both from the server and from the standalone ingest script.
 */
export const MOCK_BOOKINGS_PATH = path.resolve(process.cwd(), 'data', 'mock_bookings.json');

/**
 * Convert a raw booking JSON row into a rich, narrative string that
 * captures the business meaning of the record. This significantly
 * improves semantic search quality because the embedding model
 * can reason over natural language instead of sparse column values.
 *
 * Example output:
 * "Invoice SIS-101: Ananya Sharma booked a Football Session for ₹500 in Bengaluru
 *  on November 15, 2024. This is a one-time booking and the payment status is Completed."
 *
 * @param {object} row - Raw booking row from JSON
 * @returns {string} - Human-readable narrative description
 */
export function buildBookingNarrative(row) {
  if (!row) return '';

  const {
    invoice_id,
    city,
    customer_name,
    category,
    sport,
    total,
    date,
    status,
  } = row;

  // Format the booking date into a friendly string like "November 15, 2024".
  let formattedDate = date;
  try {
    const d = new Date(date);
    if (!Number.isNaN(d.getTime())) {
      formattedDate = new Intl.DateTimeFormat('en-IN', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(d);
    }
  } catch {
    // Fallback to the raw date string if parsing fails.
  }

  // Category-level explanation for better semantics.
  let categoryDescriptor = 'a one-time booking';
  if (category === 'Package') {
    categoryDescriptor = 'a multi-session package booking';
  } else if (category === 'Event') {
    categoryDescriptor = 'a special event booking';
  }

  const amount = typeof total === 'number' ? total : Number(total || 0);

  const baseSentence = `Invoice ${invoice_id}: ${customer_name} booked a ${sport} ${category} for \u20b9${amount} in ${city} on ${formattedDate}.`;
  const detailSentence = `This is ${categoryDescriptor} and the payment status is ${status}.`;

  return `${baseSentence} ${detailSentence}`.trim();
}

/**
 * Read all mock bookings from disk.
 *
 * @returns {Promise<object[]>}
 */
export async function readMockBookings() {
  const raw = await fs.readFile(MOCK_BOOKINGS_PATH, 'utf8');
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) {
    throw new Error('mock_bookings.json should contain an array of bookings');
  }
  return data;
}

