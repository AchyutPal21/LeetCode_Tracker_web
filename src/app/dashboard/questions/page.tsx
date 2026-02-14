import { QuestionList } from "@/components/dashboard/question-list";

export default function QuestionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Solved Questions</h1>
        <p className="text-muted-foreground text-sm">
          All questions you have successfully submitted on LeetCode.
        </p>
      </div>

      <QuestionList />
    </div>
  );
}
