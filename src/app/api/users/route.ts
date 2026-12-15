import { NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";

// Modül 1 Yetki: Üye listesi yalnızca öğretmene açıktır
export async function GET() {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const users = await db.listUsers();
  return NextResponse.json({ users });
}

