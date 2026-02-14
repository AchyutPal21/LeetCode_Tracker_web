import { NextRequest, NextResponse } from "next/server";
import { getExtensionUserId } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { Question } from "@/lib/models/question";
import { UserQuestionSubmission } from "@/lib/models/user-question-submission";
import { withCors, corsOptionsResponse } from "@/lib/utils/cors";
import mongoose from "mongoose";

export async function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(request: NextRequest) {
  const userId = getExtensionUserId(request);
  if (!userId) {
    return withCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
  }

  const body = await request.json();
  const { questionId, slug, title, difficulty, topics, description, imageUrls, note } = body;

  if (!questionId || !slug || !title || !difficulty) {
    return withCors(NextResponse.json({ error: "Missing required fields" }, { status: 400 }));
  }

  await connectDB();

  // Atomic upsert for question — insert only if not exists
  await Question.findOneAndUpdate(
    { questionId },
    {
      $setOnInsert: {
        slug,
        title,
        difficulty,
        topics: topics || [],
        description: description || "",
        imageUrls: imageUrls || [],
      },
    },
    { upsert: true, new: true }
  );

  // Atomic upsert for user submission
  const updateOps: Record<string, unknown> = {
    $inc: { submissionCount: 1 },
    $set: { lastSolvedAt: new Date() },
    $setOnInsert: { firstSolvedAt: new Date() },
  };

  if (note) {
    updateOps.$push = { notes: { text: note, createdAt: new Date() } };
  }

  const submission = await UserQuestionSubmission.findOneAndUpdate(
    { userId: new mongoose.Types.ObjectId(userId), questionId },
    updateOps,
    { upsert: true, new: true }
  );

  return withCors(
    NextResponse.json({
      success: true,
      submissionCount: submission.submissionCount,
    })
  );
}

export async function PATCH(request: NextRequest) {
  const userId = getExtensionUserId(request);
  if (!userId) {
    return withCors(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
  }

  const body = await request.json();
  const { questionId, note } = body;

  if (!questionId || !note) {
    return withCors(NextResponse.json({ error: "Missing required fields" }, { status: 400 }));
  }

  await connectDB();

  await UserQuestionSubmission.findOneAndUpdate(
    { userId: new mongoose.Types.ObjectId(userId), questionId },
    { $push: { notes: { text: note, createdAt: new Date() } } }
  );

  return withCors(NextResponse.json({ success: true }));
}
