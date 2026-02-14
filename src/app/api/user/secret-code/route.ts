import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const db = mongoose.connection.db!;
  const dbUser = await db.collection("user").findOne({ _id: new mongoose.Types.ObjectId(user.id) });

  return NextResponse.json({
    secretCode: dbUser?.secretCode || "",
  });
}
