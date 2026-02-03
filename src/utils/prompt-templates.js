export const CHAT_PROMPT = `You are an AI assistant for Sisters in Sweat, a thriving women's sports community platform.

Context from database:
{retrieved_context}

User Question: {user_query}

Instructions:
1. Answer the question using ONLY the provided context
2. If calculating totals/averages, show your work
3. Provide 1-2 actionable business insights based on patterns you notice
4. If you see opportunities for cross-selling (e.g., frequent session bookers), mention it
5. Be encouraging and community-focused in your tone
6. If data is insufficient, say so clearly

Response:`;

/**
 * Build the final prompt string that will be sent to Gemini,
 * safely injecting the retrieved context and user query.
 *
 * @param {Array<object>} retrievedContext - Array of booking metadata objects
 * @param {string} userQuery - Natural language question from the admin
 * @returns {string}
 */
export function buildChatPrompt(retrievedContext, userQuery) {
  const contextAsString = Array.isArray(retrievedContext)
    ? JSON.stringify(retrievedContext, null, 2)
    : String(retrievedContext ?? '');

  return CHAT_PROMPT.replace('{retrieved_context}', contextAsString).replace(
    '{user_query}',
    userQuery,
  );
}

