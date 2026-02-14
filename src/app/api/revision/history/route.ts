import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, getExtensionUserId } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { RevisionSession } from "@/lib/models/revision-session";
import mongoose from "mongoose";

export async function GET(request: NextRequest) {
  // Support both dashboard (session auth) and extension (bearer token) auth
  let userId: string | null = null;

  userId = getExtensionUserId(request);
  if (!userId) {
    const user = await getSessionUser();
    userId = user?.id ?? null;
  }

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const sessions = await RevisionSession.find({
    userId: new mongoose.Types.ObjectId(userId),
  })
    .sort({ startedAt: -1 })
    .limit(50)
    .lean();

  // Compute stats
  const totalSessions = sessions.length;
  const completedSessions = sessions.filter((s) => s.status === "completed").length;
  const totalAssigned = sessions.reduce((sum, s) => sum + s.questionsAssigned.length, 0);
  const totalSolved = sessions.reduce((sum, s) => sum + s.questionsSolved.length, 0);
  const completionRate = totalAssigned > 0 ? (totalSolved / totalAssigned) * 100 : 0;

  return NextResponse.json({
    sessions: sessions.map((s) => ({
      id: s._id.toString(),
      mode: s.mode,
      questionsAssigned: s.questionsAssigned.length,
      questionsSolved: s.questionsSolved.length,
      difficultyDistribution: s.difficultyDistribution,
      timeLimit: s.timeLimit,
      timeTaken: s.timeTaken,
      startedAt: s.startedAt,
      completedAt: s.completedAt,
      status: s.status,
    })),
    stats: {
      totalSessions,
      completedSessions,
      totalAssigned,
      totalSolved,
      completionRate: Math.round(completionRate),
    },
  });
}
