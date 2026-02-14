import { QuestionDetail } from "@/components/dashboard/question-detail";

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ questionId: string }>;
}) {
  const { questionId } = await params;
  const qId = parseInt(questionId);

  if (isNaN(qId)) {
    return <p className="text-muted-foreground">Invalid question ID.</p>;
  }

  return <QuestionDetail questionId={qId} />;
}
