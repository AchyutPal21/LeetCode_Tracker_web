"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Note {
  _id: string;
  text: string;
  createdAt: string;
}

interface QuestionDetail {
  questionId: number;
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topics: string[];
  description: string;
  imageUrls: string[];
  submission: {
    submissionCount: number;
    firstSolvedAt: string;
    lastSolvedAt: string;
    notes: Note[];
  } | null;
}

export function QuestionDetail({ questionId }: { questionId: number }) {
  const [data, setData] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);

  // New note form
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard/questions/${questionId}`)
      .then((r) => r.json())
      .then((d: QuestionDetail) => {
        setData(d);
        setNotes(d.submission?.notes ?? []);
        setLoading(false);
      });
  }, [questionId]);

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setAddingNote(true);
    const res = await fetch(`/api/dashboard/questions/${questionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: newNote.trim() }),
    });
    const json = await res.json();
    setNotes(json.notes ?? []);
    setNewNote("");
    setShowAddForm(false);
    setAddingNote(false);
  };

  const handleSaveEdit = async (noteId: string) => {
    if (!editText.trim()) return;
    setSavingEdit(true);
    const res = await fetch(`/api/dashboard/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noteId, text: editText.trim() }),
    });
    const json = await res.json();
    setNotes(json.notes ?? []);
    setEditingId(null);
    setSavingEdit(false);
  };

  const handleDelete = async (noteId: string) => {
    setDeletingId(noteId);
    const res = await fetch(`/api/dashboard/questions/${questionId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noteId }),
    });
    const json = await res.json();
    setNotes(json.notes ?? []);
    setDeletingId(null);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-muted rounded w-1/3" />
        <div className="h-64 bg-muted rounded" />
      </div>
    );
  }

  if (!data) return <p className="text-muted-foreground">Question not found.</p>;

  const difficultyColor =
    data.difficulty === "Easy"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400"
      : data.difficulty === "Medium"
      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-400"
      : "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-400";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold">
            {data.questionId}. {data.title}
          </h1>
          <Badge className={difficultyColor}>{data.difficulty}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.topics.map((t) => (
            <Badge key={t} variant="secondary">{t}</Badge>
          ))}
        </div>
        <a
          href={`https://leetcode.com/problems/${data.slug}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary hover:underline mt-2 inline-block"
        >
          View on LeetCode &rarr;
        </a>
      </div>

      {/* Submission Stats */}
      {data.submission && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Times Solved</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{data.submission.submissionCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">First Solved</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-medium">
                {new Date(data.submission.firstSolvedAt).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Last Solved</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-medium">
                {new Date(data.submission.lastSolvedAt).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="prose dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: data.description }}
          />
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Your Notes</CardTitle>
          {!showAddForm && (
            <Button size="sm" variant="outline" onClick={() => setShowAddForm(true)}>
              + Add Note
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add note form */}
          {showAddForm && (
            <div className="space-y-2">
              <Textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Write your note here…"
                rows={3}
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleAddNote}
                  disabled={addingNote || !newNote.trim()}
                >
                  {addingNote ? "Saving…" : "Save"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => { setShowAddForm(false); setNewNote(""); }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Existing notes */}
          {notes.length === 0 && !showAddForm && (
            <p className="text-sm text-muted-foreground">No notes yet. Add one above.</p>
          )}

          {notes.map((note, idx) => (
            <div key={note._id}>
              {idx > 0 && <Separator className="my-3" />}

              {editingId === note._id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={3}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleSaveEdit(note._id)}
                      disabled={savingEdit || !editText.trim()}
                    >
                      {savingEdit ? "Saving…" : "Save"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="group">
                  <p className="text-sm whitespace-pre-wrap">{note.text}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-muted-foreground">
                      {new Date(note.createdAt).toLocaleString()}
                    </p>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        className="text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => { setEditingId(note._id); setEditText(note.text); }}
                      >
                        Edit
                      </button>
                      <button
                        className="text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(note._id)}
                        disabled={deletingId === note._id}
                      >
                        {deletingId === note._id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
