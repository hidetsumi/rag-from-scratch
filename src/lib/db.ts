// STEP 4: STORE AND SEARCH IN POSTGRES (pgvector)

import pg from "pg";
import { DATABASE_URL, EMBEDDING_MODEL } from "../config.ts";

export const db = new pg.Pool({ connectionString: DATABASE_URL });

// pgvector takes vectors as text in this format: "[0.1,0.2,0.3]"
const toVector = (v: number[]) => `[${v.join(",")}]`;

export async function deleteDocument(docId: string) {
  await db.query("DELETE FROM chunks WHERE doc_id = $1 AND model = $2", [docId, EMBEDDING_MODEL]);
}

export async function saveChunk(docId: string, position: number, content: string, embedding: number[]) {
  await db.query(
    `INSERT INTO chunks (doc_id, position, content, embedding, model)
     VALUES ($1, $2, $3, $4::vector, $5)`,
    [docId, position, content, toVector(embedding), EMBEDDING_MODEL],
  );
}

export type SearchResult = { id: number; doc_id: string; position: number; content: string; similarity: number };

export async function findSimilar(queryVector: number[], k: number): Promise<SearchResult[]> {
  // "<=>" is pgvector's cosine DISTANCE: 0 = identical, 2 = opposite.
  // We turn it into SIMILARITY (1 - distance), which is easier to read: higher = more alike.
  const { rows } = await db.query(
    `SELECT id, doc_id, position, content,
            1 - (embedding <=> $1::vector) AS similarity
     FROM chunks
     WHERE model = $2                       -- never compare vectors from different models
     ORDER BY embedding <=> $1::vector      -- closest first
     LIMIT $3`,
    [toVector(queryVector), EMBEDDING_MODEL, k],
  );
  return rows;
}
