import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IDifficultyDistribution {
  easy: number;
  medium: number;
  hard: number;
}

export interface IRevisionSession extends Document {
  userId: Types.ObjectId;
  mode: "fixed" | "custom" | "time-based";
  questionsAssigned: number[];
  questionsSolved: number[];
  difficultyDistribution: IDifficultyDistribution;
  timeLimit: number | null;
  timeTaken: number | null;
  startedAt: Date;
  completedAt: Date | null;
  status: "in_progress" | "completed" | "abandoned";
}

const revisionSessionSchema = new Schema<IRevisionSession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "user",
    },
    mode: {
      type: String,
      required: true,
      enum: ["fixed", "custom", "time-based"],
    },
    questionsAssigned: {
      type: [Number],
      required: true,
    },
    questionsSolved: {
      type: [Number],
      default: [],
    },
    difficultyDistribution: {
      easy: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      hard: { type: Number, default: 0 },
    },
    timeLimit: {
      type: Number,
      default: null,
    },
    timeTaken: {
      type: Number,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: ["in_progress", "completed", "abandoned"],
      default: "in_progress",
    },
  },
  {
    timestamps: true,
  }
);

revisionSessionSchema.index({ userId: 1, startedAt: -1 });

export const RevisionSession: Model<IRevisionSession> =
  mongoose.models.RevisionSession ||
  mongoose.model<IRevisionSession>("RevisionSession", revisionSessionSchema);
