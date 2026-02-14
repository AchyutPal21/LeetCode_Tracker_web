import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface INote {
  text: string;
  createdAt: Date;
}

export interface IUserQuestionSubmission extends Document {
  userId: Types.ObjectId;
  questionId: number;
  submissionCount: number;
  firstSolvedAt: Date;
  lastSolvedAt: Date;
  notes: INote[];
}

const noteSchema = new Schema<INote>(
  {
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const userQuestionSubmissionSchema = new Schema<IUserQuestionSubmission>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "user",
    },
    questionId: {
      type: Number,
      required: true,
    },
    submissionCount: {
      type: Number,
      default: 1,
    },
    firstSolvedAt: {
      type: Date,
      default: Date.now,
    },
    lastSolvedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: [noteSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index: one record per user per question
userQuestionSubmissionSchema.index({ userId: 1, questionId: 1 }, { unique: true });

// For heatmap queries
userQuestionSubmissionSchema.index({ userId: 1, lastSolvedAt: 1 });

// For per-question lookups
userQuestionSubmissionSchema.index({ userId: 1, submissionCount: -1 });

export const UserQuestionSubmission: Model<IUserQuestionSubmission> =
  mongoose.models.UserQuestionSubmission ||
  mongoose.model<IUserQuestionSubmission>(
    "UserQuestionSubmission",
    userQuestionSubmissionSchema
  );
