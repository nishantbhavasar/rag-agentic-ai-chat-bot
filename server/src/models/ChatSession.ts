import mongoose, { Document, Schema, Types } from "mongoose";

export interface IChatSession extends Document {
  userId: Types.ObjectId;
  title: string;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const chatSessionSchema = new Schema<IChatSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "New Chat", trim: true },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

chatSessionSchema.index({ userId: 1, updatedAt: -1 });

export const ChatSession = mongoose.model<IChatSession>("ChatSession", chatSessionSchema);
