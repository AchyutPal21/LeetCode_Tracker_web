import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/question";
import { UserQuestionSubmission } from "@/lib/models/user-question-submission";
import mongoose, { Types } from "mongoose";

type RouteContext = { params: Promise<{ questionId: string }> };

async function resolveQuestionId(ctx: RouteContext): Promise<number | null> {
  const { questionId: str } = await ctx.params;
  const qId = parseInt(str);
  return isNaN(qId) ? null : qId;
}

export async function GET(_request: NextRequest, ctx: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const questionId = await resolveQuestionId(ctx);
  if (!questionId) return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });

  await connectDB();
  const userId = new mongoose.Types.ObjectId(user.id);

  const [question, submission] = await Promise.all([
    Question.findOne({ questionId }).lean(),
    UserQuestionSubmission.findOne({ userId, questionId }).lean(),
  ]);

  if (!question) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  return NextResponse.json({
    ...question,
    submission: submission
      ? {
          submissionCount: submission.submissionCount,
          firstSolvedAt: submission.firstSolvedAt,
          lastSolvedAt: submission.lastSolvedAt,
          notes: submission.notes,
        }
      : null,
  });
}

// POST — add a new note
export async function POST(request: NextRequest, ctx: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const questionId = await resolveQuestionId(ctx);
  if (!questionId) return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });

  const { text } = await request.json();
  if (!text?.trim()) return NextResponse.json({ error: "Note text required" }, { status: 400 });

  await connectDB();
  const userId = new mongoose.Types.ObjectId(user.id);

  const submission = await UserQuestionSubmission.findOneAndUpdate(
    { userId, questionId },
    { $push: { notes: { text: text.trim(), createdAt: new Date() } } },
    { new: true }
  );
  if (!submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  return NextResponse.json({ notes: submission.notes });
}

// PATCH — edit an existing note
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const questionId = await resolveQuestionId(ctx);
  if (!questionId) return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });

  const { noteId, text } = await request.json();
  if (!noteId || !text?.trim())
    return NextResponse.json({ error: "noteId and text required" }, { status: 400 });

  await connectDB();
  const userId = new mongoose.Types.ObjectId(user.id);

  const submission = await UserQuestionSubmission.findOneAndUpdate(
    { userId, questionId, "notes._id": new Types.ObjectId(noteId) },
    { $set: { "notes.$.text": text.trim() } },
    { new: true }
  );
  if (!submission) return NextResponse.json({ error: "Note not found" }, { status: 404 });

  return NextResponse.json({ notes: submission.notes });
}

// DELETE — remove a note
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const questionId = await resolveQuestionId(ctx);
  if (!questionId) return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });

  const { noteId } = await request.json();
  if (!noteId) return NextResponse.json({ error: "noteId required" }, { status: 400 });

  await connectDB();
  const userId = new mongoose.Types.ObjectId(user.id);

  const submission = await UserQuestionSubmission.findOneAndUpdate(
    { userId, questionId },
    { $pull: { notes: { _id: new Types.ObjectId(noteId) } } },
    { new: true }
  );
  if (!submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  return NextResponse.json({ notes: submission.notes });
}
