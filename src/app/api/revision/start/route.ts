import { NextRequest, NextResponse } from "next/server";
import { getExtensionUserId } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { RevisionSession } from "@/lib/models/revision-session";
import { selectQuestionsForRevision } from "@/lib/utils/revision-algorithm";
import { corsOptionsResponse } from "@/lib/utils/cors";
import mongoose from "mongoose";

export async function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(request: NextRequest) {
  const userId = getExtensionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { mode, count, timeLimit } = body;

  if (!mode || !count) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (!["fixed", "custom", "time-based"].includes(mode)) {
    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  }

  await connectDB();

  // Check for an active revision session
  const activeSession = await RevisionSession.findOne({
    userId: new mongoose.Types.ObjectId(userId),
    status: "in_progress",
  });

  if (activeSession) {
    return NextResponse.json(
      { error: "You already have an active revision session" },
      { status: 409 }
    );
  }

  // Select questions using the revision algorithm
  const { questions, distribution } = await selectQuestionsForRevision(
    userId,
    mode,
    mode === "fixed" ? 5 : count
  );

  if (questions.length === 0) {
    return NextResponse.json(
      { error: "No solved questions available for revision" },
      { status: 400 }
    );
  }

  // Create the revision session
  const session = await RevisionSession.create({
    userId: new mongoose.Types.ObjectId(userId),
    mode,
    questionsAssigned: questions.map((q) => q.questionId),
    questionsSolved: [],
    difficultyDistribution: distribution,
    timeLimit: mode === "time-based" ? timeLimit : null,
    startedAt: new Date(),
    status: "in_progress",
  });

  return NextResponse.json({
    sessionId: session._id.toString(),
    questions,
  });
}
