import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SafeHtml } from "@/components/SafeHtml";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MyGradesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const gradeItems = await db.listStudentGrades(user.id);

  const gradedItems = gradeItems.filter(
    (g) => g.submission && g.submission.score !== null
  );
  const totalEarned = gradedItems.reduce(
    (acc, g) => acc + (g.submission?.score || 0),
    0
  );
  const totalMax = gradedItems.reduce(
    (acc, g) => acc + g.assignment.maxScore,
    0
  );
  const averagePercent =
    totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Üst Başlık ve Not Ortalaması Özeti */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Notlarım ve Öğretmen Geri Bildirimleri
            </h1>
            <p className="text-xs text-slate-500">
              Modül 4 — Teslim ettiğiniz ödevlerin puanlarını ve öğretmeninizin
              biçimli geri bildirimlerini buradan takip edebilirsiniz.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-center">
            <span className="block text-[11px] text-indigo-600 font-medium">
              Notlandırılan
            </span>
            <span className="text-base font-bold text-indigo-950">
              {gradedItems.length} / {gradeItems.length} Ödev
            </span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
            <span className="block text-[11px] text-emerald-700 font-medium">
              Genel Başarı
            </span>
            <span className="text-base font-bold text-emerald-900">
              %{averagePercent}
            </span>
          </div>
        </div>
      </div>

      {gradeItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">
            Henüz kayıtlı olduğunuz derslerde ödev bulunmuyor.
          </p>
          <Link
            href="/dersler"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            Derslere Göz At →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {gradeItems.map(({ assignment, course, submission }) => {
            const isPast =
              new Date(assignment.dueDate).getTime() < new Date().getTime();
            const isGraded = submission && submission.score !== null;

            return (
              <div
                key={assignment.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <Link
                      href={`/dersler/${course.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline mb-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {course.title}
                    </Link>
                    <h2 className="text-base font-bold text-slate-900">
                      {assignment.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Son Teslim:{" "}
                      {new Date(assignment.dueDate).toLocaleDateString(
                        "tr-TR",
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {isGraded ? (
                      <div className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow-sm">
                        {submission.score} / {assignment.maxScore} Puan
                      </div>
                    ) : submission ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Teslim Edildi (Not Bekleniyor)
                      </span>
                    ) : isPast ? (
                      <span className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-800 text-xs font-semibold">
                        Teslim Edilmedi (Süresi Geçti)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-semibold">
                        <Clock className="w-4 h-4" />
                        Henüz Teslim Edilmedi
                      </span>
                    )}

                    <Link
                      href={`/odevler/${assignment.id}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Detay
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {submission && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <div>
                      <div className="text-xs font-bold text-slate-500 mb-1.5">
                        Teslim Yanıtınız:
                      </div>
                      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-sm">
                        <SafeHtml html={submission.content} />
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-indigo-900 mb-1.5">
                        Öğretmen Geri Bildirimi:
                      </div>
                      <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5 text-sm min-h-[72px]">
                        {isGraded && submission.feedback ? (
                          <SafeHtml html={submission.feedback} />
                        ) : isGraded ? (
                          <span className="text-xs text-slate-500 italic">
                            Puan verildi, yazılı geri bildirim eklenmedi.
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            Öğretmeniniz henüz bu teslimi değerlendirmedi.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

