import { ChromaClient } from "chromadb";
import { pipeline } from "@xenova/transformers";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new ChromaClient({
  path: "http://localhost:8000",
});

const textExtractor = await pipeline(
  "feature-extraction",
  "Xenova/clip-vit-base-patch32",
);

const extractor = await pipeline(
  "image-feature-extraction",
  "Xenova/clip-vit-base-patch32",
);

async function createEmbedding(input) {
  const output = await extractor(input, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
}

async function createTextEmbedding(text) {
  const output = await textExtractor(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
}

async function run() {
  const collection = await client.getOrCreateCollection({
    name: "image_demo",
  });

  console.log("Collection ready");

  // 3️⃣ Add images
  const imagePaths = [
    "./images/yellow_shirt4.jpeg",
    "./images/red_shirt2.jpeg",
    "./images/red_shirt3.jpeg",
    "./images/yellow_shirt1.jpeg",
    "./images/yellow_shirt2.jpeg",
    "./images/yellow_shirt3.jpeg",
  ];

  const embeddings = [];
  const ids = [];
  const metadatas = [];

  for (let i = 0; i < imagePaths.length; i++) {
    const fullPath = path.join(__dirname, imagePaths[i]);

    console.log("Embedding:", fullPath);

    const vector = await createEmbedding(fullPath);

    embeddings.push(vector);
    ids.push(`img_${i}`);
    metadatas.push({ path: imagePaths[i] });
  }

  await collection.add({
    ids,
    embeddings,
    metadatas,
  });

  console.log("Images stored!");

  // 4️⃣ Query with TEXT
  const queryImage = path.join(__dirname, "./images/test_image_1.jpeg");
  console.log("Embedding:", queryImage);
  const queryEmbedding = await createEmbedding(queryImage);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: 2,
  });

  console.log("\n🔎 Query:", queryImage);
  console.log(queryEmbedding.distances);
  console.log("🔥 Most Similar Images:");
  console.log(results.metadatas);
  console.log(results.distances);
}

run();
