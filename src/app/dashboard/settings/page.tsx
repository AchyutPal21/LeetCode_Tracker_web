"use client";

import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [secretCode, setSecretCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/user/secret-code")
      .then((r) => r.json())
      .then((d) => {
        setSecretCode(d.secretCode || "");
        setLoading(false);
      });
  }, []);

  const handleRotate = async () => {
    setRotating(true);
    const res = await fetch("/api/user/secret-code/rotate", { method: "POST" });
    const data = await res.json();
    setSecretCode(data.secretCode);
    setRotating(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(secretCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Manage your account and extension connection.
        </p>
      </div>

      {/* Profile Info */}
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-muted-foreground">Name</Label>
              <p className="font-medium">{session?.user?.name || "—"}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Email</Label>
              <p className="font-medium">{session?.user?.email || "—"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Extension Secret Code */}
      <Card>
        <CardHeader>
          <CardTitle>Extension Secret Code</CardTitle>
          <CardDescription>
            Use this code to connect your browser extension to your account. Keep
            it private.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={loading ? "Loading..." : secretCode}
              readOnly
              className="font-mono"
            />
            <Button variant="outline" onClick={handleCopy} disabled={loading}>
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>
          <Button
            variant="destructive"
            onClick={handleRotate}
            disabled={rotating}
          >
            {rotating ? "Generating..." : "Generate New Code"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Generating a new code will disconnect any currently connected
            extension. You will need to re-enter the new code in the extension.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
