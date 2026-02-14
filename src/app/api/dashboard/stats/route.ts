import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { UserQuestionSubmission } from "@/lib/models/user-question-submission";
import { Question } from "@/lib/models/question";
import mongoose from "mongoose";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(user.id);

  // Aggregation: join submissions with questions to get difficulty breakdown
  const stats = await UserQuestionSubmission.aggregate([
    { $match: { userId } },
    {
      $lookup: {
        from: "questions",
        localField: "questionId",
        foreignField: "questionId",
        as: "question",
      },
    },
    { $unwind: "$question" },
    {
      $group: {
        _id: "$question.difficulty",
        count: { $sum: 1 },
        totalSubmissions: { $sum: "$submissionCount" },
      },
    },
  ]);

  const result = { total: 0, easy: 0, medium: 0, hard: 0, totalSubmissions: 0 };

  for (const s of stats) {
    const count = s.count;
    result.total += count;
    result.totalSubmissions += s.totalSubmissions;
    switch (s._id) {
      case "Easy":
        result.easy = count;
        break;
      case "Medium":
        result.medium = count;
        break;
      case "Hard":
        result.hard = count;
        break;
    }
  }

  return NextResponse.json(result);
}
