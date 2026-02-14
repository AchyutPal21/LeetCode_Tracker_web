import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/utils/auth-helpers";
import { connectDB } from "@/lib/db";
import { generateSecretCode } from "@/lib/utils/secret-code";
import mongoose from "mongoose";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const newCode = generateSecretCode();
  const db = mongoose.connection.db!;

  await db.collection("user").updateOne(
    { _id: new mongoose.Types.ObjectId(user.id) },
    { $set: { secretCode: newCode } }
  );

  return NextResponse.json({ secretCode: newCode });
}
