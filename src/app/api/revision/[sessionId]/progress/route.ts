import { NextRequest, NextResponse } from "next/server";
import { getExtensionUserId } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { RevisionSession } from "@/lib/models/revision-session";
import mongoose from "mongoose";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const userId = getExtensionUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await params;
  const body = await request.json();

  await connectDB();

  const session = await RevisionSession.findOne({
    _id: new mongoose.Types.ObjectId(sessionId),
    userId: new mongoose.Types.ObjectId(userId),
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  // Handle abandon request
  if (body.abandon) {
    session.status = "abandoned";
    session.completedAt = new Date();
    session.timeTaken = Date.now() - session.startedAt.getTime();
    await session.save();

    return NextResponse.json({
      success: true,
      status: "abandoned",
      assigned: session.questionsAssigned.length,
      solved: session.questionsSolved.length,
      timeTaken: session.timeTaken,
    });
  }

  // Handle question solved
  const { questionId } = body;
  if (!questionId) {
    return NextResponse.json({ error: "Missing questionId" }, { status: 400 });
  }

  // Add to solved if not already
  if (!session.questionsSolved.includes(questionId)) {
    session.questionsSolved.push(questionId);
  }

  // Check if all questions are solved
  if (session.questionsSolved.length >= session.questionsAssigned.length) {
    session.status = "completed";
    session.completedAt = new Date();
    session.timeTaken = Date.now() - session.startedAt.getTime();
  }

  await session.save();

  return NextResponse.json({
    success: true,
    status: session.status,
    solved: session.questionsSolved.length,
    total: session.questionsAssigned.length,
    timeTaken: session.timeTaken,
  });
}
