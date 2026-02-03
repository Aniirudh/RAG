import { genAI, EMBEDDING_MODEL_NAME, CHAT_MODEL_NAME } from '../config/gemini.config.js';
import { buildChatPrompt } from '../utils/prompt-templates.js';

const SYSTEM_ROLE =
  'You are an AI assistant for Sisters in Sweat, an empowering women\'s sports community. ' +
  'Keep your response short and concise. Respond as a "Strategic Admin Assistant" and provide actionable business insights.';

/**
 * Simple exponential backoff retry helper for Gemini calls.
 * This is intentionally lightweight but protects against transient
 * rate limiting and network errors.
 */
async function withRetry(fn, { retries = 3, baseDelayMs = 400 } = {}) {
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      if (attempt > retries) {
        throw err;
      }
      const delay = baseDelayMs * 2 ** (attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/**
 * Get a single embedding vector for an arbitrary text string.
 *
 * @param {string} text
 * @returns {Promise<number[]>}
 */
export async function getEmbeddingForText(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('getEmbeddingForText: text must be a non-empty string');
  }

  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL_NAME });

  const result = await withRetry(() =>
    model.embedContent({
      content: {
        parts: [{ text }],
      },
    }),
  );

  const embedding = result.embedding?.values || result.embedding || [];
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error('Failed to generate embedding from Gemini');
  }
  return embedding;
}

/**
 * Generate an insightful, analytics-focused answer given the user
 * query and the retrieved booking context from ChromaDB.
 *
 * @param {string} userQuery
 * @param {Array<object>} retrievedContext
 * @returns {Promise<string>}
 */
export async function generateAnswerFromContext(userQuery, retrievedContext) {
  const model = genAI.getGenerativeModel({
    model: CHAT_MODEL_NAME,
    systemInstruction: SYSTEM_ROLE,
  });

  const prompt = buildChatPrompt(retrievedContext, userQuery);

  // Basic structured logging for debugging and analytics.
  // In production this could be wired to a proper logger.
  console.info('[SIS-AI] Incoming query:', userQuery);
  console.info(
    '[SIS-AI] Retrieved context sample:',
    Array.isArray(retrievedContext) ? retrievedContext.slice(0, 3) : retrievedContext,
  );

  const result = await withRetry(() =>
    model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
    }),
  );

  const text = result.response?.text?.() ?? result.response?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned an empty response');
  }

  return text;
}

