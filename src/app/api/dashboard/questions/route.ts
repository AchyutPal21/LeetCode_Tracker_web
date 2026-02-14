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
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const difficulty = searchParams.get("difficulty");
  const search = searchParams.get("search");
  const sort = searchParams.get("sort") || "recent";

  await connectDB();

  const userId = new mongoose.Types.ObjectId(user.id);

  // Build match stage for question filters
  const questionMatch: Record<string, unknown> = {};
  if (difficulty && ["Easy", "Medium", "Hard"].includes(difficulty)) {
    questionMatch["question.difficulty"] = difficulty;
  }
  if (search) {
    questionMatch["question.title"] = { $regex: search, $options: "i" };
  }

  // Sort options
  const sortStage: Record<string, 1 | -1> =
    sort === "submissions"
      ? { submissionCount: -1 }
      : sort === "difficulty"
      ? { "question.difficulty": 1 }
      : { lastSolvedAt: -1 };

  const pipeline: mongoose.PipelineStage[] = [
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
  ];

  if (Object.keys(questionMatch).length > 0) {
    pipeline.push({ $match: questionMatch });
  }

  // Get total count
  const countPipeline = [...pipeline, { $count: "total" }];
  const countResult = await UserQuestionSubmission.aggregate(countPipeline);
  const total = countResult[0]?.total || 0;

  // Get paginated results
  pipeline.push(
    { $sort: sortStage },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    {
      $project: {
        questionId: 1,
        submissionCount: 1,
        firstSolvedAt: 1,
        lastSolvedAt: 1,
        notesCount: { $size: "$notes" },
        title: "$question.title",
        slug: "$question.slug",
        difficulty: "$question.difficulty",
        topics: "$question.topics",
      },
    }
  );

  const questions = await UserQuestionSubmission.aggregate(pipeline);

  return NextResponse.json({
    questions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
