import mongoose, { Document, Schema, Types } from "mongoose";

export interface ISourceCitation {
  filename: string;
  page: number;
  chapter?: string;
  section?: string;
}

export interface IMessage extends Document {
  sessionId: Types.ObjectId;
  role: "user" | "assistant" | "system" | "error";
  content: string;
  sources: ISourceCitation[];
  createdAt: Date;
}

const sourceSchema = new Schema<ISourceCitation>(
  {
    filename: { type: String, required: true },
    page: { type: Number, required: true },
    chapter: { type: String },
    section: { type: String },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: "ChatSession", required: true, index: true },
    role: {
      type: String,
      enum: ["user", "assistant", "system", "error"],
      required: true,
    },
    content: { type: String, required: true },
    sources: { type: [sourceSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ sessionId: 1, createdAt: 1 });

export const Message = mongoose.model<IMessage>("Message", messageSchema);
