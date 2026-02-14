import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { signExtensionToken } from "@/lib/utils/jwt";
import { withCors, corsOptionsResponse } from "@/lib/utils/cors";
import mongoose from "mongoose";

// Handle OPTIONS preflight sent by browser extensions
export async function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(request: NextRequest) {
  let body;
  try {
    body = await request.json();
  } catch {
    return withCors(
      NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
    );
  }

  const { secretCode } = body;

  if (!secretCode || typeof secretCode !== "string") {
    return withCors(
      NextResponse.json({ error: "Secret code is required" }, { status: 400 })
    );
  }

  await connectDB();
  const db = mongoose.connection.db!;

  // Better Auth stores users in the "user" collection (lowercase)
  const user = await db.collection("user").findOne({ secretCode });

  if (!user) {
    return withCors(
      NextResponse.json({ error: "Invalid secret code" }, { status: 401 })
    );
  }

  const token = signExtensionToken(user._id.toString());

  return withCors(
    NextResponse.json({
      token,
      userId: user._id.toString(),
      name: user.name,
      leetcodeHandle: user.leetcodeHandle,
    })
  );
}
