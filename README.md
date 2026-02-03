## Sports PLatform AI Admin

Sports Platform AI Admin is a RAG-based natural language analytics chatbot for a women's sports community platform.  
Admins can ask questions like **"How many football sessions in Bengaluru last month?"** and get clear answers plus business growth insights.

### Tech Stack

- **Runtime**: Node.js + Express
- **Vector Store**: CSV file with embeddings (simple, no external dependencies)
- **Embeddings**: Google `text-embedding-004`
- **LLM**: Gemini 1.5 Flash
- **Similarity Search**: Cosine similarity (in-memory)

### Project Structure

- `src/config/gemini.config.js` – Gemini client & model names
- `src/services/data.service.js` – Semantic augmentation + mock data IO
- `src/services/vector.service.js` – CSV-based vector store + similarity search
- `src/services/ai.service.js` – Embedding + chat calls to Gemini
- `src/controllers/chat.controller.js` – Chat, ingest, and health handlers
- `src/routes/api.routes.js` – REST API routes
- `src/utils/prompt-templates.js` – Prompt template + builder
- `src/ingest.js` – Standalone ingestion script
- `src/server.js` – Express server bootstrap
- `data/mock_bookings.json` – 50 realistic mock booking records
- `data/bookings_with_vectors.csv` – Vector embeddings stored in CSV (created by ingestion)

### Setup

1. **Install dependencies**

```bash
cd sis-admin-ai
npm install
```

2. **Configure environment**

Copy `.env.example` to `.env` and set your values:

```bash
cp .env.example .env
```

Required variables:

- **`GEMINI_API_KEY`** – Gemini API key (required)
- **`PORT`** – API port (default `3000`, optional)

### Running the System

1. **Ingest mock bookings**

This will:
- Read `data/mock_bookings.json`
- Convert each row into a rich narrative string
- Generate embeddings using Gemini API
- Store everything in `data/bookings_with_vectors.csv`

```bash
npm run ingest
```

**Note**: This may take a few minutes as it generates embeddings for all 50 bookings via the Gemini API.

2. **Start the API server**

```bash
npm start
```

Server runs at `http://localhost:3000`.

### API Endpoints

- **POST `/api/chat`**

  - **Body**:

    ```json
    { "query": "How many football sessions in Bengaluru last month?" }
    ```

  - **Response**:

    ```json
    {
      "answer": "There were 8 football sessions booked in Bengaluru in January 2026...",
      "sources": [
        {
          "invoice_id": "SIS-131",
          "city": "Bengaluru",
          "customer_name": "Muskan Jain",
          "category": "Session",
          "sport": "Football",
          "total": 640,
          "date": "2026-01-22",
          "status": "Completed",
          "narrative": "Invoice SIS-131: ..."
        }
      ]
    }
    ```

- **POST `/api/ingest`** (development)

  - Triggers the same ingestion pipeline as `npm run ingest`.

- **GET `/api/health`**

  - Returns overall status and vector store status:

    ```json
    {
      "status": "ok",
      "vector_store": "ready",
      "timestamp": "2026-02-03T12:00:00.000Z"
    }
    ```

### Semantic Augmentation Logic

Each raw booking row is converted into a narrative string in `buildBookingNarrative`:

- Combines **invoice id, customer name, city, sport, category, total, date, and status**
- Formats the date into a friendly string (e.g., "November 15, 2025")
- Adds category explanations like:
  - **Session** – one-time booking
  - **Event** – special event booking
  - **Package** – multi-session package

Example:

> Invoice SIS-101: Ananya Sharma booked a Football Session for ₹500 in Bengaluru on November 10, 2025. This is a one-time booking and the payment status is Completed.

This gives Gemini rich context to answer analytics questions and infer trends.

### RAG Flow

1. Admin sends a natural language query to `/api/chat`.
2. Service:
   - Embeds the query with `text-embedding-004`.
   - Reads embeddings from `bookings_with_vectors.csv`.
   - Calculates cosine similarity between query embedding and all stored embeddings.
   - Extracts the top 10 most similar records and passes them into a structured prompt.
3. Gemini (1.5 Flash) returns:
   - Direct answer (totals, counts, trends).
   - 1–2 business insights (growth tips, cross-sell opportunities).

The prompt template explicitly instructs Gemini to:

- Show its work when calculating totals/averages.
- Suggest **cross-sell opportunities** (e.g., frequent session bookers → packages).
- Provide **growth recommendations** (e.g., low bookings in a city → marketing push).

### Business Intelligence Examples

- **Analytics**: "Total revenue from Mumbai in December"
- **Trend analysis**: "Which sport is most popular overall?"
- **Capacity insights**: "Is the yoga event filling up fast?"
- **Cross-sell**: "Who booked 3+ sessions without a package?"
- **Growth**: "Which city needs a marketing push?"

These are handled by combining Chroma search results with Gemini’s reasoning over the structured booking metadata.

