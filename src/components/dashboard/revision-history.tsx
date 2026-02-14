"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface RevisionSessionRow {
  id: string;
  mode: string;
  questionsAssigned: number;
  questionsSolved: number;
  difficultyDistribution: { easy: number; medium: number; hard: number };
  timeLimit: number | null;
  timeTaken: number | null;
  startedAt: string;
  completedAt: string | null;
  status: string;
}

interface RevisionStats {
  totalSessions: number;
  completedSessions: number;
  totalAssigned: number;
  totalSolved: number;
  completionRate: number;
}

export function RevisionHistory() {
  const [sessions, setSessions] = useState<RevisionSessionRow[]>([]);
  const [stats, setStats] = useState<RevisionStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/revision/history")
      .then((r) => r.json())
      .then((d) => {
        setSessions(d.sessions || []);
        setStats(d.stats || null);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-20 animate-pulse bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatDuration = (ms: number | null) => {
    if (!ms) return "—";
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400">Completed</Badge>;
      case "abandoned":
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-400">Abandoned</Badge>;
      case "in_progress":
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-400">In Progress</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Total Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.totalSessions}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-emerald-500">
                {stats.completedSessions}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Questions Solved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {stats.totalSolved}/{stats.totalAssigned}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Completion Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.completionRate}%</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Session list */}
      {sessions.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            No revision sessions yet. Start one from the browser extension!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const progress =
              session.questionsAssigned > 0
                ? (session.questionsSolved / session.questionsAssigned) * 100
                : 0;

            return (
              <Card key={session.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {statusBadge(session.status)}
                      <Badge variant="outline" className="capitalize">
                        {session.mode}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {new Date(session.startedAt).toLocaleDateString()}{" "}
                        {new Date(session.startedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatDuration(session.timeTaken)}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        {session.questionsSolved}/{session.questionsAssigned}{" "}
                        solved
                      </span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          session.status === "completed"
                            ? "bg-emerald-500"
                            : session.status === "abandoned"
                            ? "bg-yellow-500"
                            : "bg-blue-500"
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Difficulty breakdown */}
                  <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="text-emerald-500">
                      Easy: {session.difficultyDistribution.easy}
                    </span>
                    <span className="text-yellow-500">
                      Medium: {session.difficultyDistribution.medium}
                    </span>
                    <span className="text-red-500">
                      Hard: {session.difficultyDistribution.hard}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
