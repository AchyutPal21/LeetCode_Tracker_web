import { connectDB } from "@/lib/db";
import { UserQuestionSubmission } from "@/lib/models/user-question-submission";
import { Question } from "@/lib/models/question";
import mongoose from "mongoose";

interface RevisionQuestion {
  questionId: number;
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
}

interface DistributionLimits {
  easy: number;
  medium: number;
  hard: number;
}

/**
 * Select questions for a revision session based on mode and difficulty distribution.
 */
export async function selectQuestionsForRevision(
  userId: string,
  mode: "fixed" | "custom" | "time-based",
  count: number
): Promise<{
  questions: RevisionQuestion[];
  distribution: DistributionLimits;
}> {
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);

  // Get all questions the user has solved
  const submissions = await UserQuestionSubmission.aggregate([
    { $match: { userId: userObjectId } },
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
      $project: {
        questionId: "$question.questionId",
        slug: "$question.slug",
        title: "$question.title",
        difficulty: "$question.difficulty",
      },
    },
  ]);

  if (submissions.length === 0) {
    return { questions: [], distribution: { easy: 0, medium: 0, hard: 0 } };
  }

  // Difficulty distribution rules
  const limits: DistributionLimits =
    mode === "time-based"
      ? {
          hard: Math.ceil(count * 0.2),
          medium: Math.ceil(count * 0.7),
          easy: Math.ceil(count * 0.1),
        }
      : {
          hard: Math.ceil(count * 0.3),
          medium: Math.ceil(count * 0.5),
          easy: Math.ceil(count * 0.2),
        };

  // Group by difficulty
  const byDifficulty: Record<string, RevisionQuestion[]> = {
    Easy: [],
    Medium: [],
    Hard: [],
  };

  for (const s of submissions) {
    byDifficulty[s.difficulty]?.push({
      questionId: s.questionId,
      slug: s.slug,
      title: s.title,
      difficulty: s.difficulty,
    });
  }

  // Shuffle each bucket
  for (const key of Object.keys(byDifficulty)) {
    byDifficulty[key] = shuffle(byDifficulty[key]);
  }

  // Select from each bucket respecting limits
  const selected: RevisionQuestion[] = [];
  const actualDistribution: DistributionLimits = { easy: 0, medium: 0, hard: 0 };

  // First pass: fill each difficulty up to its limit
  const hardQ = byDifficulty["Hard"].slice(0, limits.hard);
  const medQ = byDifficulty["Medium"].slice(0, limits.medium);
  const easyQ = byDifficulty["Easy"].slice(0, limits.easy);

  selected.push(...hardQ, ...medQ, ...easyQ);
  actualDistribution.hard = hardQ.length;
  actualDistribution.medium = medQ.length;
  actualDistribution.easy = easyQ.length;

  // If we don't have enough, fill remaining from any difficulty
  if (selected.length < count) {
    const remaining = count - selected.length;
    const selectedIds = new Set(selected.map((q) => q.questionId));
    const allRemaining = submissions.filter(
      (s: RevisionQuestion) => !selectedIds.has(s.questionId)
    );
    const extra = shuffle(allRemaining).slice(0, remaining);
    selected.push(...extra);

    for (const q of extra) {
      switch (q.difficulty) {
        case "Easy":
          actualDistribution.easy++;
          break;
        case "Medium":
          actualDistribution.medium++;
          break;
        case "Hard":
          actualDistribution.hard++;
          break;
      }
    }
  }

  // Trim to exact count
  const finalQuestions = shuffle(selected).slice(0, count);

  return { questions: finalQuestions, distribution: actualDistribution };
}

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
