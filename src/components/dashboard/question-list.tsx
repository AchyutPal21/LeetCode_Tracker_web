"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface QuestionRow {
  questionId: number;
  title: string;
  slug: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topics: string[];
  submissionCount: number;
  lastSolvedAt: string;
  notesCount: number;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function QuestionList() {
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const fetchQuestions = async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (difficulty) params.set("difficulty", difficulty);

    const res = await fetch(`/api/dashboard/questions?${params}`);
    const data = await res.json();
    setQuestions(data.questions || []);
    setPagination(data.pagination || pagination);
    setLoading(false);
  };

  useEffect(() => {
    fetchQuestions();
  }, [difficulty]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchQuestions(1);
  };

  const difficultyColor = (d: string) => {
    switch (d) {
      case "Easy":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400";
      case "Medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-400";
      case "Hard":
        return "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-400";
      default:
        return "";
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-3">
        <form onSubmit={handleSearch} className="flex-1">
          <Input
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <div className="flex gap-1">
          {["", "Easy", "Medium", "Hard"].map((d) => (
            <Button
              key={d}
              variant={difficulty === d ? "default" : "outline"}
              size="sm"
              onClick={() => setDifficulty(d)}
            >
              {d || "All"}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead className="w-24">Difficulty</TableHead>
              <TableHead className="w-20">Solved</TableHead>
              <TableHead className="w-20">Notes</TableHead>
              <TableHead className="w-32">Last Solved</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : questions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No questions found. Start solving on LeetCode!
                </TableCell>
              </TableRow>
            ) : (
              questions.map((q) => (
                <TableRow key={q.questionId}>
                  <TableCell>
                    <Link
                      href={`/dashboard/questions/${q.questionId}`}
                      className="font-medium hover:underline"
                    >
                      {q.questionId}. {q.title}
                    </Link>
                    {q.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {q.topics.slice(0, 3).map((t) => (
                          <Badge key={t} variant="secondary" className="text-xs">
                            {t}
                          </Badge>
                        ))}
                        {q.topics.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{q.topics.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge className={difficultyColor(q.difficulty)}>
                      {q.difficulty}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono">{q.submissionCount}x</TableCell>
                  <TableCell className="text-muted-foreground">
                    {q.notesCount || 0}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(q.lastSolvedAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(pagination.page - 1) * pagination.limit + 1}-
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
            {pagination.total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => fetchQuestions(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchQuestions(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
