import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

/**
 * Modül 4: Öğrenci ödev teslimi oluşturma ve düzenleme
 * Yetki & Kurallar:
 * - Yalnızca derse kayıtlı (approved) öğrenci teslim yapabilir.
 * - Son teslim tarihi geçince teslim ve düzenleme sunucuda reddedilir.
 * - Not verilmişse öğrenci teslimini düzenleyemez.
 */
async function handleUpsertSubmission(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  if (auth.user.role !== "student") {
    return NextResponse.json(
      { error: "Ödev teslimini yalnızca öğrenciler yapabilir." },
      { status: 403 }
    );
  }

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
  }

  const enrollment = await db.getEnrollment(assignment.courseId, auth.user.id);
  if (enrollment?.status !== "approved") {
    return NextResponse.json(
      { error: "Bu ödeve yalnızca derse kayıtlı öğrenciler teslim yapabilir." },
      { status: 403 }
    );
  }

  // Sunucu taraflı son teslim tarihi denetimi
  if (new Date().getTime() > new Date(assignment.dueDate).getTime()) {
    return NextResponse.json(
      { error: "Bu ödevin son teslim tarihi geçtiği için teslim veya düzenleme yapılamaz." },
      { status: 400 }
    );
  }

  const existing = await db.getSubmission(assignment.id, auth.user.id);
  if (existing && existing.score !== null) {
    return NextResponse.json(
      { error: "Öğretmen tarafından notlandırılmış bir teslim düzenlenemez." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const contentRaw = String(body.content || "");

    if (isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Ödev teslim yanıtı boş bırakılamaz." },
        { status: 400 }
      );
    }

    const submission = await db.upsertSubmission({
      assignmentId: assignment.id,
      studentId: auth.user.id,
      content: sanitizeRichText(contentRaw),
    });

    return NextResponse.json({ submission });
  } catch {
    return NextResponse.json(
      { error: "Teslim kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  return handleUpsertSubmission(req, ctx);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  return handleUpsertSubmission(req, ctx);
}

/**
 * Modül 4: Öğrenci teslimini son teslim tarihine kadar ve not verilmeden önce geri çeker.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  if (auth.user.role !== "student") {
    return NextResponse.json(
      { error: "Bu işlem yalnızca öğrenciler içindir." },
      { status: 403 }
    );
  }

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
  }

  if (new Date().getTime() > new Date(assignment.dueDate).getTime()) {
    return NextResponse.json(
      { error: "Son teslim tarihi geçtiği için teslim geri çekilemez." },
      { status: 400 }
    );
  }

  const existing = await db.getSubmission(assignment.id, auth.user.id);
  if (!existing) {
    return NextResponse.json(
      { error: "Geri çekilecek teslim bulunamadı." },
      { status: 404 }
    );
  }

  if (existing.score !== null) {
    return NextResponse.json(
      { error: "Notlandırılmış bir teslim geri çekilemez." },
      { status: 400 }
    );
  }

  await db.deleteSubmission(assignment.id, auth.user.id);
  return NextResponse.json({ ok: true });
}

