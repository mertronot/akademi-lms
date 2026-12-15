"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Assignment, PublicUser, Submission } from "@/lib/types";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SafeHtml } from "@/components/SafeHtml";
import {
  FileText,
  ArrowLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  Trash2,
  Edit3,
  Award,
  Save,
  UserX,
} from "lucide-react";

interface AssignmentDetailClientProps {
  user: PublicUser;
  initialAssignment: Assignment & { courseTitle: string; teacherId: string };
  isOwner: boolean;
  initialMySubmission: Submission | null;
  initialSubmissions: Submission[];
  unsubmittedStudents: {
    studentId: string;
    studentName: string;
    studentEmail: string;
  }[];
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AssignmentDetailClient({
  initialAssignment,
  isOwner,
  initialMySubmission,
  initialSubmissions,
  unsubmittedStudents,
}: AssignmentDetailClientProps) {
  const router = useRouter();
  const [assignment, setAssignment] = useState(initialAssignment);
  const [mySubmission, setMySubmission] = useState<Submission | null>(
    initialMySubmission
  );
  const [submissions, setSubmissions] =
    useState<Submission[]>(initialSubmissions);

  // Öğrenci Teslim Formu State
  const [submissionContent, setSubmissionContent] = useState(
    initialMySubmission?.content || ""
  );
  const [editingSubmission, setEditingSubmission] = useState(
    !initialMySubmission
  );

  // Öğretmen Ödev Düzenleme State
  const [editingAssignment, setEditingAssignment] = useState(false);
  const [editTitle, setEditTitle] = useState(assignment.title);
  const [editDesc, setEditDesc] = useState(assignment.description);
  const [editDueDate, setEditDueDate] = useState(
    toDatetimeLocalValue(assignment.dueDate)
  );
  const [editMaxScore, setEditMaxScore] = useState(assignment.maxScore);

  // Öğretmen Notlandırma State (Seçili Teslim)
  const [activeGradingId, setActiveGradingId] = useState<string | null>(
    initialSubmissions[0]?.id || null
  );
  const [gradeScores, setGradeScores] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const s of initialSubmissions) {
      map[s.id] = s.score !== null ? String(s.score) : "";
    }
    return map;
  });
  const [gradeFeedbacks, setGradeFeedbacks] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      for (const s of initialSubmissions) {
        map[s.id] = s.feedback || "";
      }
      return map;
    }
  );

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isPastDue =
    new Date().getTime() > new Date(assignment.dueDate).getTime();
  const isGraded = mySubmission !== null && mySubmission.score !== null;
  const canStudentModify = !isPastDue && !isGraded;

  // ================= MODÜL 3: ÖDEV DÜZENLEME & SİLME =================
  const handleUpdateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          dueDate: new Date(editDueDate).toISOString(),
          maxScore: Number(editMaxScore),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Ödev güncellenemedi.",
        });
        return;
      }
      setAssignment({ ...assignment, ...data.assignment });
      setEditingAssignment(false);
      setMessage({
        type: "success",
        text: "Ödev bilgileri başarıyla güncellendi.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAssignment = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push(`/dersler/${assignment.courseId}`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 4: ÖĞRENCİ TESLİM / DÜZENLEME / GERİ ÇEKME =================
  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}/submissions`, {
        method: mySubmission ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: submissionContent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Teslim kaydedilemedi.",
        });
        return;
      }
      setMySubmission(data.submission);
      setSubmissionContent(data.submission.content);
      setEditingSubmission(false);
      setMessage({
        type: "success",
        text: "Ödev tesliminiz biçimli olarak kaydedildi.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleWithdrawSubmission = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}/submissions`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Teslim geri çekilemedi.",
        });
        return;
      }
      setMySubmission(null);
      setSubmissionContent("");
      setEditingSubmission(true);
      setMessage({
        type: "success",
        text: "Ödev tesliminiz başarıyla geri çekildi.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 4: ÖĞRETMEN NOTLANDIRMA =================
  const handleGradeSubmission = async (
    e: React.FormEvent,
    submissionId: string
  ) => {
    e.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/submissions/${submissionId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: Number(gradeScores[submissionId]),
          feedback: gradeFeedbacks[submissionId] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Not kaydedilemedi.",
        });
        return;
      }
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId ? { ...s, ...data.submission } : s
        )
      );
      setMessage({
        type: "success",
        text: "Öğrenci puanı ve biçimli geri bildiriminiz kaydedildi.",
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Üst Geri Linki */}
      <div className="flex items-center justify-between">
        <Link
          href={`/dersler/${assignment.courseId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          {assignment.courseTitle} Dersine Dön
        </Link>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Ödev Detay Kartı */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        {editingAssignment && isOwner ? (
          <form onSubmit={handleUpdateAssignment} className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Ödev Bilgilerini Düzenle
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ödev Başlığı
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Son Teslim Tarihi
                </label>
                <input
                  type="datetime-local"
                  required
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Maksimum Puan
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={1000}
                  value={editMaxScore}
                  onChange={(e) => setEditMaxScore(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Biçimli Ödev Açıklaması
              </label>
              <RichTextEditor
                value={editDesc}
                onChange={setEditDesc}
                minHeight="180px"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingAssignment(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Save className="w-3.5 h-3.5" />
                Kaydet
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      isPastDue
                        ? "bg-rose-100 text-rose-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {isPastDue ? "Süresi Geçti" : "Açık"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    Maksimum Puan: {assignment.maxScore}
                  </span>
                  <span className="text-xs text-slate-500">
                    Son Teslim:{" "}
                    <strong className="text-slate-800">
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
                    </strong>
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {assignment.title}
                </h1>
              </div>

              {isOwner && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingAssignment(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDeleteAssignment}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Sil
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Ödev Açıklaması ve Yönerge
              </h2>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                <SafeHtml html={assignment.description} />
              </div>
            </div>
          </>
        )}
      </div>

      {/* ================= ÖĞRENCİ GÖRÜNÜMÜ (MODÜL 4) ================= */}
      {!isOwner && (
        <div className="space-y-6">
          {/* Notlandırılmışsa Not ve Öğretmen Geri Bildirimi Kartı */}
          {mySubmission && mySubmission.score !== null && (
            <div className="bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-200 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Ödev Notunuz ve Öğretmen Geri Bildirimi
                    </h2>
                    <p className="text-xs text-slate-500">
                      Değerlendirme Tarihi:{" "}
                      {mySubmission.gradedAt
                        ? new Date(mySubmission.gradedAt).toLocaleDateString(
                            "tr-TR",
                            {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )
                        : "-"}
                    </p>
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-base font-bold text-center">
                  {mySubmission.score} / {assignment.maxScore} Puan
                </div>
              </div>

              <div className="mt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 mb-2">
                  Öğretmen Geri Bildirimi (Biçimli Metin):
                </h3>
                <div className="bg-white border border-indigo-100 rounded-xl p-4">
                  <SafeHtml html={mySubmission.feedback} />
                </div>
              </div>
            </div>
          )}

          {/* Öğrenci Teslim Durumu ve Editör Formu */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ödev Teslimim
                </h2>
                <p className="text-xs text-slate-500">
                  Modül 4 — Öğrenci ödeve biçimli metin editörüyle yanıt yazarak
                  teslim eder. Son teslim tarihine kadar ve not verilmeden önce
                  düzenleyebilir veya geri çekebilir.
                </p>
              </div>

              {mySubmission && canStudentModify && !editingSubmission && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingSubmission(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Teslimi Düzenle
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleWithdrawSubmission}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Teslimi Geri Çek
                  </button>
                </div>
              )}
            </div>

            {mySubmission && !editingSubmission ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-xl">
                  <span className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Teslim Edildi
                  </span>
                  <span>
                    Teslim Tarihi:{" "}
                    {new Date(mySubmission.submittedAt).toLocaleDateString(
                      "tr-TR",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }
                    )}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <SafeHtml html={mySubmission.content} />
                </div>
              </div>
            ) : canStudentModify ? (
              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Ödev Teslim Yanıtınız (Biçimli Metin Editörü — Kural 1)
                  </label>
                  <RichTextEditor
                    value={submissionContent}
                    onChange={setSubmissionContent}
                    placeholder="Ödev yanıtınızı, açıklamalarınızı, kod bloklarınızı veya bağlantılarınızı biçimli olarak buraya yazın..."
                    minHeight="220px"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  {mySubmission && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmissionContent(mySubmission.content);
                        setEditingSubmission(false);
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    >
                      İptal
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                    {busy
                      ? "Kaydediliyor..."
                      : mySubmission
                      ? "Teslimi Güncelle"
                      : "Ödevi Teslim Et"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                Bu ödevin son teslim tarihi geçtiği için yeni teslim yapılamaz
                veya mevcut teslim düzenlenemez.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= ÖĞRETMEN GÖRÜNÜMÜ (MODÜL 4: TESLİMLER, NOTLANDIRMA VE TESLİM ETMEYENLER) ================= */}
      {isOwner && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sol 8 Sütun: Gelen Teslimler ve Biçimli Geri Bildirim ile Notlandırma */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Gelen Öğrenci Teslimleri ({submissions.length})
              </h2>
              <p className="text-xs text-slate-500">
                Modül 4 — Öğrencilerin biçimli teslimlerini inceleyin, maksimum
                puanı ({assignment.maxScore}) geçmeyecek şekilde puanlayın ve
                editörle geri bildirim yazın.
              </p>
            </div>

            {submissions.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                Henüz bu ödeve teslim yapan öğrenci bulunmuyor.
              </div>
            ) : (
              <div className="space-y-4">
                {submissions.map((sub) => {
                  const isOpen = activeGradingId === sub.id;

                  return (
                    <div
                      key={sub.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {sub.studentName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {sub.studentEmail} · Teslim:{" "}
                            {new Date(sub.submittedAt).toLocaleDateString(
                              "tr-TR",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {sub.score !== null ? (
                            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                              Puan: {sub.score} / {assignment.maxScore}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                              Notlandırılmadı
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setActiveGradingId(isOpen ? null : sub.id)
                            }
                            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                          >
                            {isOpen ? "Formu Kapat" : "Notlandır / Düzenle"}
                          </button>
                        </div>
                      </div>

                      {/* Öğrencinin Biçimli Yanıtı */}
                      <div>
                        <div className="text-xs font-semibold text-slate-500 mb-1.5">
                          Öğrencinin Teslim Yanıtı:
                        </div>
                        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
                          <SafeHtml html={sub.content} />
                        </div>
                      </div>

                      {/* Mevcut Geri Bildirim Özeti */}
                      {!isOpen && sub.score !== null && (
                        <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5">
                          <div className="text-xs font-semibold text-indigo-900 mb-1">
                            Verilen Geri Bildirim:
                          </div>
                          <SafeHtml html={sub.feedback} />
                        </div>
                      )}

                      {/* Notlandırma ve Biçimli Geri Bildirim Formu */}
                      {isOpen && (
                        <form
                          onSubmit={(e) => handleGradeSubmission(e, sub.id)}
                          className="bg-indigo-50/40 border border-indigo-200 rounded-xl p-4 space-y-4"
                        >
                          <div className="max-w-xs">
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Puan (0 - {assignment.maxScore} arası)
                            </label>
                            <input
                              type="number"
                              required
                              min={0}
                              max={assignment.maxScore}
                              value={gradeScores[sub.id] ?? ""}
                              onChange={(e) =>
                                setGradeScores((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Öğretmen Geri Bildirimi (Biçimli Metin Editörü —
                              Kural 1)
                            </label>
                            <RichTextEditor
                              value={gradeFeedbacks[sub.id] ?? ""}
                              onChange={(html) =>
                                setGradeFeedbacks((prev) => ({
                                  ...prev,
                                  [sub.id]: html,
                                }))
                              }
                              placeholder="Öğrencinin teslimine ilişkin değerlendirmenizi biçimli metin olarak yazın..."
                              minHeight="130px"
                            />
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="submit"
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm"
                            >
                              <Save className="w-3.5 h-3.5" />
                              Notu ve Geri Bildirimi Kaydet
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sağ 4 Sütun: Modül 4 — Teslim Etmeyen Öğrenciler Listesi */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Teslim Etmeyen Öğrenciler ({unsubmittedStudents.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Derse kayıtlı olup henüz teslim yapmayanlar
                  </p>
                </div>
              </div>

              {unsubmittedStudents.length === 0 ? (
                <div className="mt-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium text-center">
                  Derse kayıtlı tüm öğrenciler bu ödevi teslim etti!
                </div>
              ) : (
                <div className="mt-3 divide-y divide-slate-100">
                  {unsubmittedStudents.map((st) => (
                    <div key={st.studentId} className="py-2.5">
                      <p className="text-xs font-bold text-slate-800">
                        {st.studentName}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {st.studentEmail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

