// STEPS 5 and 6: SEARCH + ANSWER (the full RAG)
// 1. Turns the question into a vector.
// 2. Fetches the TOP_K most similar chunks from Postgres.
// 3. Passes those chunks (as TEXT) to the local chat model so it writes the answer.
//
// Usage: npm run ask -- "¿Cuántas lunas tiene Marte?"

import { CHAT_MODEL, OLLAMA_URL, TOP_K } from "./config.ts";
import { embed } from "./lib/embeddings.ts";
import { db, findSimilar } from "./lib/db.ts";

const question = process.argv.slice(2).join(" ");
if (!question) {
  console.log('Usage: npm run ask -- "your question"');
  process.exit(1);
}

// --- Retrieval ---
const [vector] = await embed([question], "query");
const chunks = await findSimilar(vector, TOP_K);
await db.end();

// --- Augmentation: build the prompt with the retrieved context ---
const context = chunks.map((c, i) => `<chunk ${i + 1}>\n${c.content}\n</chunk ${i + 1}>`).join("\n\n");

const system = `You answer questions using ONLY the Wikipedia chunks you are given.
- Answer in the same language as the question, in 1 to 3 sentences.
- If the answer is not in the chunks, say that you could not find that information in the documents.
- At the end, list in square brackets which chunks you used, for example [1, 3].`;

const user = `${context}\n\nQuestion: ${question}`;

// --- Generation: call the local Ollama model ---
const res = await fetch(`${OLLAMA_URL}/api/chat`, {
  method: "POST",
  body: JSON.stringify({
    model: CHAT_MODEL,
    stream: false,
    options: { temperature: 0 }, // 0 = more stable answers, no "creativity"
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  }),
});
if (!res.ok) {
  console.error(`Ollama returned ${res.status}. Is it running? Try: ollama serve`);
  process.exit(1);
}
const json: any = await res.json();

console.log(`\nQuestion: ${question}\n`);
console.log(`Answer: ${json.message.content}\n`);
console.log("Chunks used as context:");
for (const [i, c] of chunks.entries()) {
  console.log(`  [${i + 1}] ${c.content.split("\n")[0]}  (similarity ${c.similarity.toFixed(3)})`);
}
