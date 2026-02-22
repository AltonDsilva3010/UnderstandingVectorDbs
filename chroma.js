import { ChromaClient } from "chromadb";

const client = new ChromaClient({
  path: "http://localhost:8000",
});

async function run() {
  console.log("Connected to Chroma");

  const collection = await client.getOrCreateCollection({
    name: "my_collection",
  });
  console.log("Collection ready:", collection.name);
  await collection.add({
    ids: ["1", "2"],
    documents: ["User authentication logic", "Payment retry mechanism"],
    embeddings: [
      [0.1, 0.2, 0.3],
      [0.4, 0.5, 0.6],
    ],
    metadatas: [{ type: "auth" }, { type: "payment" }],
  });

  const results = await collection.query({
    queryEmbeddings: [[0.1, 0.2, 0.25]],
    nResults: 2,
  });

  console.log(results);
}

run();
