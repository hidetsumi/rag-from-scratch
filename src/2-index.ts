// INDEX: reads every article in data/, splits it into chunks, computes their
// embeddings and stores them in Postgres.
//
// Usage: npm run index
// Safe to run again: before saving an article it deletes its previous version.

import { readdir, readFile } from "node:fs/promises";
import { CHUNK_SIZE, DATA_DIR } from "./config.ts";
import { chunkText } from "./lib/chunking.ts";
import { embed } from "./lib/embeddings.ts";
import { db, deleteDocument, saveChunk } from "./lib/db.ts";

const files = (await readdir(DATA_DIR)).filter((f) => f.endsWith(".txt"));
let total = 0;

for (const file of files) {
  const title = file.replace(/\.txt$/, "");
  const text = await readFile(`${DATA_DIR}/${file}`, "utf8");

  const chunks = chunkText(title, text, CHUNK_SIZE);

  // Embeddings are computed in batches of 16 chunks: faster than one at a time.
  const vectors: number[][] = [];
  for (let i = 0; i < chunks.length; i += 16) {
    vectors.push(...(await embed(chunks.slice(i, i + 16), "passage")));
  }

  await deleteDocument(title);
  for (let i = 0; i < chunks.length; i++) {
    await saveChunk(title, i, chunks[i], vectors[i]);
  }

  total += chunks.length;
  console.log(`✓ ${title}: ${chunks.length} chunks`);
}

console.log(`\nDone: ${total} chunks stored in Postgres.`);
await db.end();
