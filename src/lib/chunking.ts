// STEP 2: CHUNKING
// Splits an article into chunks of up to ~CHUNK_SIZE characters, keeping paragraphs whole.
//
// Each chunk starts with the article and section it comes from, for example:
//   [Neptuno (planeta) › Historia › Descubrimiento]
// That way the chunk makes sense on its own: a paragraph saying "it was first observed
// in 1612" is useless if you don't know it's about Neptune.

// Sections that add nothing useful for answering questions (Spanish Wikipedia names).
const IGNORED_SECTIONS = ["referencias", "bibliografía", "enlaces externos", "véase también", "notas", "fuentes"];

export function chunkText(title: string, text: string, maxSize: number): string[] {
  const chunks: string[] = [];
  const sectionPath: string[] = []; // current sections: ["Historia", "Descubrimiento"]
  let skipping = false;
  let current: string[] = []; // paragraphs collected for the chunk being built

  const closeChunk = () => {
    if (current.length === 0) return;
    const header = `[${[title, ...sectionPath].join(" › ")}]`;
    chunks.push(`${header}\n${current.join("\n")}`);
    current = [];
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.replace(/​/g, "").trim(); // strip zero-width spaces
    if (!line) continue;

    // Is it a section heading? e.g. "== Historia ==" (level 1) or "=== Nombre ===" (level 2)
    const heading = line.match(/^(=+)\s*(.+?)\s*=+$/);
    if (heading) {
      closeChunk(); // a chunk never mixes two sections
      const level = heading[1].length - 1;
      sectionPath.length = level - 1;
      sectionPath[level - 1] = heading[2];
      skipping = IGNORED_SECTIONS.includes(sectionPath[0]?.toLowerCase() ?? "");
      continue;
    }
    if (skipping) continue;

    // A very long paragraph is split by sentences.
    for (const piece of splitIfLong(line, maxSize)) {
      const currentLength = current.reduce((sum, p) => sum + p.length, 0);
      if (currentLength + piece.length > maxSize) closeChunk();
      current.push(piece);
    }
  }
  closeChunk();
  return chunks;
}

function splitIfLong(paragraph: string, maxSize: number): string[] {
  if (paragraph.length <= maxSize) return [paragraph];
  const sentences = paragraph.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [paragraph];
  const parts: string[] = [];
  let current = "";
  for (const s of sentences) {
    if (current && current.length + s.length > maxSize) {
      parts.push(current.trim());
      current = "";
    }
    current += s;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}
