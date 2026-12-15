import { NextRequest, NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { sanitizeRichText } from "@/lib/sanitize";

// Modül 4: Öğretmen teslimi puanlar (maksimum puanı geçemez) ve editörle geri bildirim yazar
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const submission = await db.getSubmissionById((await params).id);
  if (!submission) {
    return NextResponse.json({ error: "Teslim bulunamadı." }, { status: 404 });
  }

  const assignment = await db.getAssignmentById(submission.assignmentId);
  if (!assignment) {
    return NextResponse.json({ error: "İlgili ödev bulunamadı." }, { status: 404 });
  }

  if (assignment.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Yalnızca dersin öğretmeni bu ödevi notlandırabilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const rawScore = body.score;
    const score = Number(rawScore);
    const feedbackRaw = String(body.feedback || "");

    if (
      rawScore === "" ||
      rawScore === null ||
      rawScore === undefined ||
      !Number.isFinite(score)
    ) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir puan girin." },
        { status: 400 }
      );
    }

    if (score < 0 || score > assignment.maxScore) {
      return NextResponse.json(
        {
          error: `Verilen puan 0 ile ödevin maksimum puanı (${assignment.maxScore}) arasında olmalıdır.`,
        },
        { status: 400 }
      );
    }

    const updated = await db.gradeSubmission(submission.id, {
      score: Math.round(score),
      feedback: sanitizeRichText(feedbackRaw),
    });

    return NextResponse.json({ submission: updated });
  } catch {
    return NextResponse.json(
      { error: "Notlandırma kaydedilirken hata oluştu." },
      { status: 500 }
    );
  }
}

