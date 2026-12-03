// STEP 3: EMBEDDINGS
// Turns text into a 384-number vector with a Hugging Face model that runs on your Mac
// (downloaded the first time, ~120 MB, then cached).

import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { EMBEDDING_MODEL } from "../config.ts";

let extractor: FeatureExtractionPipeline | null = null;

async function loadModel() {
  if (!extractor) {
    extractor = await pipeline("feature-extraction", EMBEDDING_MODEL);
  }
  return extractor;
}

// e5 models expect a prefix telling them what kind of text they receive:
//   "passage: " for the documents being stored
//   "query: "   for the user's question
// It still works without the prefix, but search quality drops.
type Kind = "passage" | "query";

export async function embed(texts: string[], kind: Kind): Promise<number[][]> {
  const model = await loadModel();
  const output = await model(
    texts.map((t) => `${kind}: ${t}`),
    {
      pooling: "mean", // averages the vectors of all tokens → 1 vector per text
      normalize: true, // puts every vector on the same scale so they can be compared
    },
  );
  return output.tolist() as number[][];
}
