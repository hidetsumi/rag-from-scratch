// STEP 1: LOAD THE DOCUMENTS
// Downloads the plain text of each Wikipedia article and saves it to data/<title>.txt
//
// Usage: npm run download

import { access, mkdir, writeFile } from "node:fs/promises";
import { ARTICLES, DATA_DIR, WIKIPEDIA_API } from "./config.ts";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const exists = (path: string) => access(path).then(() => true, () => false);

await mkdir(DATA_DIR, { recursive: true });

for (const title of ARTICLES) {
  if (await exists(`${DATA_DIR}/${title}.txt`)) {
    console.log(`· ${title} (already downloaded)`);
    continue;
  }
  // Pause between requests: Wikipedia rate-limits clients that go too fast.
  await sleep(2000);

  // Public Wikipedia API: "explaintext" returns the article without HTML.
  const url = new URL(WIKIPEDIA_API);
  url.search = new URLSearchParams({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    redirects: "1",
    format: "json",
    titles: title,
  }).toString();

  // Wikipedia asks clients to identify the program making the requests.
  const res = await fetch(url, { headers: { "User-Agent": "rag-from-scratch/0.1 (learning project)" } });
  if (!res.ok) {
    console.warn(`⚠️  Wikipedia returned ${res.status} for "${title}". Run the script again in a minute.`);
    continue;
  }
  const json: any = await res.json();
  const page: any = Object.values(json.query.pages)[0];

  if (!page.extract) {
    console.warn(`⚠️  "${title}" not found. Check that the title is exact.`);
    continue;
  }

  await writeFile(`${DATA_DIR}/${title}.txt`, page.extract);
  console.log(`✓ ${title}  (${page.extract.length.toLocaleString("en")} characters)`);
}
