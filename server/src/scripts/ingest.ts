import mongoose from "mongoose";
import { env } from "../config/env.js";
import { ingestDocuments } from "../ai/ingestion/pdfIngestion.js";

function parseArgs(): { force: boolean } {
  const args = process.argv.slice(2);
  return { force: args.includes("--force") };
}

async function main() {
  const { force } = parseArgs();

  console.log("Starting PDF ingestion pipeline...");
  if (force) {
    console.log("Force mode enabled — re-ingesting all PDFs\n");
  } else {
    console.log("");
  }

  try {
    await mongoose.connect(env.mongoUri);
    console.log("Connected to MongoDB\n");

    const results = await ingestDocuments({
      force,
      onProgress: (filename, message) => {
        console.log(`  [${filename}] ${message}`);
      },
    });

    console.log("\nIngestion Results:");
    console.log("─".repeat(60));

    for (const result of results) {
      const icon =
        result.status === "ingested" ? "✓" : result.status === "skipped" ? "○" : "✗";

      const methodLabel = result.extractionMethod
        ? ` (${result.extractionMethod}${result.pageCount ? `, ${result.pageCount} pages` : ""}${result.chunks ? `, ${result.chunks} chunks` : ""})`
        : "";

      console.log(`${icon} ${result.filename}: ${result.status}${methodLabel}`);

      if (result.ocrPagesProcessed && result.ocrPagesProcessed > 0) {
        console.log(`  Vision API calls: ${result.ocrPagesProcessed}`);
      }
      if (result.message) {
        console.log(`  ${result.message}`);
      }
    }

    console.log("\nIngestion complete.");
  } catch (error) {
    console.error("Ingestion failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

main();
