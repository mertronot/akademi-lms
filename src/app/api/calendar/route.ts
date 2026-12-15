import { NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const items = await db.listCalendarAssignmentsForUser(auth.user);
  return NextResponse.json({ items });
}

