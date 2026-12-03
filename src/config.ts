// Everything you can change in the project lives here.

// Spanish Wikipedia articles to download.
// Replace this list with any topic you like (use the exact article title).
export const ARTICLES = [
  "Sistema solar",
  "Sol",
  "Mercurio (planeta)",
  "Venus (planeta)",
  "Tierra",
  "Luna",
  "Marte (planeta)",
  "Cinturón de asteroides",
  "Júpiter (planeta)",
  "Saturno (planeta)",
  "Urano (planeta)",
  "Neptuno (planeta)",
  "Plutón (planeta enano)",
  "Cometa",
  "Vía Láctea",
];
export const WIKIPEDIA_API = "https://es.wikipedia.org/w/api.php";

// Hugging Face embedding model (runs on your Mac through Transformers.js).
// It is multilingual, so it handles Spanish well. It produces 384-number vectors.
export const EMBEDDING_MODEL = "Xenova/multilingual-e5-small";
export const DIMENSIONS = 384;

// Model that writes the final answer (runs in Ollama, also local and free).
export const CHAT_MODEL = "qwen2.5:3b";
export const OLLAMA_URL = "http://localhost:11434";

// Database (the one from docker-compose.yml).
export const DATABASE_URL = "postgres://rag:rag@localhost:5433/rag";

// Chunking: approximate maximum size of each chunk, in characters.
export const CHUNK_SIZE = 1000;

// How many chunks each search returns.
export const TOP_K = 4;

// Folder where downloaded articles are stored.
export const DATA_DIR = "data";
