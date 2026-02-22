import { ChromaClient } from "chromadb";
import { pipeline } from "@xenova/transformers";

const client = new ChromaClient({
  path: "http://localhost:8000",
});

const extractor = await pipeline(
  "feature-extraction",
  "Xenova/all-MiniLM-L6-v2",
);

async function createEmbedding(text) {
  const output = await extractor(text, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data); // convert Float32Array to normal array
}

async function run() {
  const collection = await client.getOrCreateCollection({
    name: "auto_collection",
  });

  const docs = [
    "I like Apples and Oranges",
    "Blue t-shirts are really blue",
    "I don't want to go to Work",
    "Coding is boring!",
  ];

  const embeddings = [];

  for (let doc of docs) {
    const vector = await createEmbedding(doc);
    embeddings.push(vector);
  }

  await collection.add({
    ids: docs.map((_, i) => i.toString()),
    documents: docs,
    embeddings: embeddings,
  });

  console.log("Documents stored!");
  const queryText = "Where do you go";

  const queryEmbedding = await createEmbedding(queryText);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: 1,
  });

  console.log("\n🔎 Query:", queryText);
  console.log("\n🔥 Most Similar Results:");
  console.log(results.documents);
}

run();
