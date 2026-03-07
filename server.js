import express from "express";
import multer from "multer";
import cors from "cors";
import { ChromaClient } from "chromadb";
import { pipeline } from "@xenova/transformers";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

const app = express();
app.use(cors());
app.use(express.json());
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

// Serve stored images publicly
app.use("/images", express.static("images"));

// Multer config (store in /images)
const storage = multer.memoryStorage();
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
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    console.log("Uploading image to Cloudinary...");
    const base64String = file.buffer.toString("base64");
    const dataURI = `data:${file.mimetype};base64,${base64String}`;

    const uploadResult = await cloudinary.uploader.upload(dataURI, {
      folder: "image_demo",
    });

    const imageUrl = uploadResult.secure_url;

    console.log("Uploaded to:", imageUrl);

    const embedding = await createEmbedding(imageUrl);

    const id = uuidv4();

    await collection.add({
      ids: [id],
      embeddings: [embedding],
      metadatas: [
        {
          path: imageUrl,
          filename: file.originalname,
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
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    const tempPath = `temp_${uuidv4()}.jpg`;
    fs.writeFileSync(tempPath, file.buffer);
    const queryEmbedding = await createEmbedding(tempPath);

    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: 5,
    });

    fs.unlinkSync(tempPath); // delete temp query image

    res.json(results.metadatas[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Search failed" });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
