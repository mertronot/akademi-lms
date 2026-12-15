import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  if (auth.user.role !== "student") {
    return NextResponse.json(
      { error: "Notlarım ekranı öğrenciler içindir." },
      { status: 403 }
    );
  }

  const grades = await db.listStudentGrades(auth.user.id);
  return NextResponse.json({ grades });
}

