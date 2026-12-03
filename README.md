# rag-from-scratch

A basic RAG (Retrieval-Augmented Generation) pipeline with no frameworks. It runs 100% locally and costs nothing:

- **Data:** 15 Spanish Wikipedia articles about the solar system
- **Embeddings:** `Xenova/multilingual-e5-small` from Hugging Face, via Transformers.js (384 dimensions)
- **Vector database:** Postgres 17 + pgvector, in Docker
- **Chat model:** `qwen2.5:3b` in Ollama

## How it works

```
INDEX (once)
  Wikipedia → text → chunks → embeddings → Postgres (content + vector + model)

ASK (every time)
  question → embedding → Postgres returns the 4 closest chunks
           → chunks + question → Qwen → answer citing its chunks
```

| Step | File |
|---|---|
| 1. Load documents | `src/1-download.ts` |
| 2. Chunking | `src/lib/chunking.ts` |
| 3. Embeddings | `src/lib/embeddings.ts` |
| 4. Store in the vector database | `src/lib/db.ts`, `src/2-index.ts`, `sql/schema.sql` |
| 5. Search | `src/3-search.ts` |
| 6. Answer | `src/4-ask.ts` |

Everything configurable (articles, models, chunk size, how many results to fetch) lives in `src/config.ts`.

## Database schema

| Column | Type | Purpose |
|---|---|---|
| `id` | bigserial | Row identifier |
| `doc_id` | text | Source article |
| `position` | int | Order of the chunk within the article |
| `content` | text | Original text, the part that gets sent to the LLM |
| `embedding` | vector(384) | Used for similarity search |
| `model` | text | Embedding model that produced the vector, so vectors from different models are never mixed |
| `created_at` | timestamptz | When the chunk was indexed |

## Requirements

- Node.js 22+
- Docker Desktop
- Ollama with the model: `ollama pull qwen2.5:3b`

## Usage

```bash
npm install
docker compose up -d        # Postgres + pgvector on port 5433
npm run download            # fetches the articles into data/
npm run index               # chunks + embeddings → Postgres (~1 min)
npm run search -- "¿Cuántas lunas tiene Marte?"   # retrieval only, no LLM
npm run ask -- "¿Cuántas lunas tiene Marte?"      # full RAG
```

To look at the database directly:

```bash
docker compose exec db psql -U rag -c "SELECT id, doc_id, left(content, 80) FROM chunks LIMIT 5;"
```

## Sample results

| Question | Answer | Notes |
|---|---|---|
| ¿Cuántas lunas tiene Marte? | Two moons, Phobos and Deimos | ✓ Correct, but it cited chunk 1 when the fact was in chunk 2 |
| ¿Quién descubrió Neptuno? | Galle found it, after Le Verrier calculated its position | ✓ Correct |
| ¿Cuál es la capital de Francia? | Information not found in the documents | ✓ Did not make anything up |
| Which planet has the Great Red Spot? | Mentions Jupiter, but answers in Spanish and leads with Neptune | ✗ English question over Spanish data: retrieval and answer both degrade |

## Lessons learned / next steps

- e5 similarities are all high (0.75–0.90). The **ranking** matters, not the raw number.
  Off-topic questions still score lower (~0.77 vs ~0.88).
- A 3B model sometimes cites the wrong chunk or ignores the language instruction. **Measure** quality instead of eyeballing it.
- Next: a set of questions with their correct chunk, and a hit rate@k metric (step 2 of the roadmap).
