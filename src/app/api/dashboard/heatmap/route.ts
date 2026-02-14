import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { UserQuestionSubmission } from "@/lib/models/user-question-submission";
import mongoose from "mongoose";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const year = parseInt(searchParams.get("year") || String(new Date().getFullYear()));

  await connectDB();

  const userId = new mongoose.Types.ObjectId(user.id);
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year + 1, 0, 1);

  // Aggregate submissions by day
  const heatmapData = await UserQuestionSubmission.aggregate([
    {
      $match: {
        userId,
        lastSolvedAt: { $gte: startDate, $lt: endDate },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$lastSolvedAt" },
        },
        count: { $sum: 1 },
        submissions: { $sum: "$submissionCount" },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: "$_id",
        count: 1,
        submissions: 1,
      },
    },
  ]);

  return NextResponse.json({ year, data: heatmapData });
}
