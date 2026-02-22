import express from "express";
import multer from "multer";
import cors from "cors";
import { ChromaClient } from "chromadb";
import { pipeline } from "@xenova/transformers";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

const app = express();
app.use(cors());
app.use(express.json());

// Serve stored images publicly
app.use("/images", express.static("images"));

// Multer config (store in /images)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "images/");
  },
  filename: function (req, file, cb) {
    const uniqueName = uuidv4() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

const client = new ChromaClient({
  host: "localhost",
  port: 8000,
});

const extractor = await pipeline(
  "image-feature-extraction",
  "Xenova/clip-vit-base-patch32",
);

async function createEmbedding(imagePath) {
  const output = await extractor(imagePath, {
    pooling: "mean",
    normalize: true,
  });

  return Array.from(output.data);
}

const collection = await client.getOrCreateCollection({
  name: "image_demo",
});

console.log("Chroma collection ready.");

app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    const filePath = req.file.path;

    console.log("Uploading:", filePath);

    const embedding = await createEmbedding(filePath);

    const id = uuidv4();

    await collection.add({
      ids: [id],
      embeddings: [embedding],
      metadatas: [
        {
          path: `http://localhost:3000/${filePath}`,
          filename: req.file.originalname,
        },
      ],
    });

    res.json({
      message: "Image uploaded and stored successfully",
      id,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed" });
  }
});

app.post("/search", upload.single("image"), async (req, res) => {
  try {
    const imagePath = req.file.path;

    const queryEmbedding = await createEmbedding(imagePath);

    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: 5,
    });

    fs.unlinkSync(imagePath); // delete temp query image

    res.json(results.metadatas[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Search failed" });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
