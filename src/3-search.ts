// SEARCH: shows which chunks the database finds for a question, WITHOUT the LLM.
// Use it to check that retrieval works before blaming the chat model.
//
// Usage: npm run search -- "¿Cuántas lunas tiene Marte?"

import { TOP_K } from "./config.ts";
import { embed } from "./lib/embeddings.ts";
import { db, findSimilar } from "./lib/db.ts";

const question = process.argv.slice(2).join(" ");
if (!question) {
  console.log('Usage: npm run search -- "your question"');
  process.exit(1);
}

const [vector] = await embed([question], "query");
console.log(`\nQuestion: ${question}`);
console.log(`Question vector: [${vector.slice(0, 5).map((n) => n.toFixed(4)).join(", ")}, ...] (${vector.length} numbers)\n`);

const results = await findSimilar(vector, TOP_K);
for (const [i, r] of results.entries()) {
  console.log(`#${i + 1}  similarity ${r.similarity.toFixed(3)}  (row ${r.id})`);
  console.log(`    ${r.content.slice(0, 300).replace(/\n/g, "\n    ")}${r.content.length > 300 ? "…" : ""}\n`);
}
await db.end();
