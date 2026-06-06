import mongoose, { Document, Schema } from "mongoose";

export type ExtractionMethod = "text" | "vision_ocr" | "mixed";

export interface IDocumentRecord extends Document {
  filename: string;
  hash: string;
  ingestedAt: Date;
  extractionMethod: ExtractionMethod;
  pageCount: number;
  ocrPagesProcessed: number;
}

const documentSchema = new Schema<IDocumentRecord>(
  {
    filename: { type: String, required: true, unique: true },
    hash: { type: String, required: true },
    ingestedAt: { type: Date, default: Date.now },
    extractionMethod: {
      type: String,
      enum: ["text", "vision_ocr", "mixed"],
      default: "text",
    },
    pageCount: { type: Number, default: 0 },
    ocrPagesProcessed: { type: Number, default: 0 },
  },
  { timestamps: false }
);

export const DocumentRecord = mongoose.model<IDocumentRecord>("Document", documentSchema);
