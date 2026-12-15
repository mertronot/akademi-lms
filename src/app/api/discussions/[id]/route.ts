import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const message = await db.getDiscussionMessageById((await params).id);
  if (!message) {
    return NextResponse.json(
      { error: "Mesaj bulunamadı." },
      { status: 404 }
    );
  }

  // Mesajın görünürlüğünü herkese açma/kapatma yetkisi yalnızca dersin öğretmenine aittir
  if (auth.user.id !== message.courseTeacherId && auth.user.role !== "teacher") {
    return NextResponse.json(
      {
        error:
          "Yetkisiz işlem: Mesajların görünürlüğünü yalnızca dersin öğretmeni değiştirebilir.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const isVisible = Boolean(body.isVisible);

    const updated = await db.toggleDiscussionMessageVisibility(
      (await params).id,
      isVisible
    );

    return NextResponse.json({ message: updated });
  } catch {
    return NextResponse.json(
      { error: "Görünürlük güncellenirken hata oluştu." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const message = await db.getDiscussionMessageById((await params).id);
  if (!message) {
    return NextResponse.json(
      { error: "Mesaj bulunamadı." },
      { status: 404 }
    );
  }

  // Mesajı silme: Yalnızca mesajın yazarı veya dersin öğretmeni silebilir
  const isAuthor = auth.user.id === message.authorId;
  const isCourseTeacher = auth.user.id === message.courseTeacherId;

  if (!isAuthor && !isCourseTeacher) {
    return NextResponse.json(
      {
        error: "Yetkisiz işlem: Bu mesajı yalnızca yazarı veya dersin öğretmeni silebilir.",
      },
      { status: 403 }
    );
  }

  await db.deleteDiscussionMessage((await params).id);
  return NextResponse.json({ ok: true });
}
