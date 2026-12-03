-- Enables the "vector" data type in Postgres.
CREATE EXTENSION IF NOT EXISTS vector;

-- One row per text chunk.
CREATE TABLE IF NOT EXISTS chunks (
  id          bigserial PRIMARY KEY,
  doc_id      text        NOT NULL,          -- which file it came from
  position    int         NOT NULL,          -- order of the chunk inside the file
  content     text        NOT NULL,          -- the original text: this is what gets passed to the LLM
  embedding   vector(384) NOT NULL,          -- 384 numbers: the "meaning coordinates"
  model       text        NOT NULL,          -- which model produced the vector (never mix models)
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Index so that nearest-vector search stays fast even with thousands of rows.
CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops);
