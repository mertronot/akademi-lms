"use client";

import React, { useEffect, useState, useMemo } from "react";
import { DiscussionMessage, PublicUser } from "@/lib/types";
import { SafeHtml } from "@/components/SafeHtml";
import {
  MessageSquare,
  Send,
  CornerDownRight,
  Eye,
  EyeOff,
  Trash2,
  ShieldCheck,
  User,
  AlertCircle,
  HelpCircle,
  Clock,
  CheckCircle2,
  Lock,
} from "lucide-react";

interface CourseDiscussionProps {
  courseId: string;
  weekId: string;
  currentUser: PublicUser;
  isTeacher: boolean;
  topicTitle?: string;
}

export function CourseDiscussion({
  courseId,
  weekId,
  currentUser,
  isTeacher,
  topicTitle,
}: CourseDiscussionProps) {
  const [messages, setMessages] = useState<DiscussionMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [newQuestion, setNewQuestion] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/courses/${courseId}/discussions?weekId=${encodeURIComponent(weekId)}`
      );
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch {
      // Hata durumunda sessizce devam et
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [courseId, weekId]);

  // Soruları ve alt cevaplarını grupla
  const threadList = useMemo(() => {
    const parentMap = new Map<string, DiscussionMessage[]>();
    const roots: DiscussionMessage[] = [];

    for (const msg of messages) {
      if (msg.parentId) {
        const list = parentMap.get(msg.parentId) || [];
        list.push(msg);
        parentMap.set(msg.parentId, list);
      } else {
        roots.push(msg);
      }
    }

    return roots.map((root) => ({
      root,
      replies: parentMap.get(root.id) || [],
    }));
  }, [messages]);

  const handlePostMessage = async (
    e: React.FormEvent,
    parentId: string | null = null
  ) => {
    e.preventDefault();
    setActionError("");

    const text = parentId ? replyContent.trim() : newQuestion.trim();
    if (!text) return;

    setSubmitting(true);
    try {
      // Düz metni p etiketiyle sarmalayarak HTML uyumlu hale getir
      const formattedContent = text.startsWith("<") ? text : `<p>${text}</p>`;

      const res = await fetch(`/api/courses/${courseId}/discussions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekId,
          content: formattedContent,
          parentId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Mesaj gönderilemedi.");
        return;
      }

      setMessages((prev) => [...prev, data.message]);
      if (parentId) {
        setReplyContent("");
        setReplyingToId(null);
      } else {
        setNewQuestion("");
      }
    } catch {
      setActionError("Sunucu bağlantısı sırasında bir hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = async (
    messageId: string,
    currentVisibility: boolean
  ) => {
    setActionError("");
    try {
      const nextState = !currentVisibility;
      const res = await fetch(`/api/discussions/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: nextState }),
      });

      if (!res.ok) {
        const data = await res.json();
        setActionError(data.error || "Görünürlük değiştirilemedi.");
        return;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, isVisible: nextState } : m
        )
      );
    } catch {
      setActionError("Görünürlük güncellenirken hata oluştu.");
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setActionError("");
    try {
      const res = await fetch(`/api/discussions/${messageId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        setActionError(data.error || "Mesaj silinemedi.");
        return;
      }

      setMessages((prev) =>
        prev.filter((m) => m.id !== messageId && m.parentId !== messageId)
      );
    } catch {
      setActionError("Mesaj silinirken hata oluştu.");
    }
  };

  return (
    <div className="mt-10 pt-8 border-t border-slate-200">
      {/* Başlık ve Bilgi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Konu Tartışması &amp; Soru-Cevap
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {topicTitle ? `"${topicTitle}"` : "Bu konu"} hakkında soru sorabilir,
            fikirlerinizi paylaşabilir ve eğitmen yanıtlarını inceleyebilirsiniz.
          </p>
        </div>

        {isTeacher && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-semibold self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            Öğretmen Moderasyonu Aktif
          </span>
        )}
      </div>

      {actionError && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Yeni Soru / Başlık Gönderme Formu */}
      <form onSubmit={(e) => handlePostMessage(e, null)} className="mb-8">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-all shadow-sm">
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
            {isTeacher
              ? "Tartışmaya Bir Konu / Soru Başlatın:"
              : "Bu Ders Notuyla İlgili Soru Sorun:"}
          </label>
          <textarea
            required
            rows={3}
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder={
              isTeacher
                ? "Öğrencilerinize yönelik bir tartışma sorusu veya açıklama yazın..."
                : "Anlamadığınız bir yeri, kod örneğini veya merak ettiğiniz soruyu buraya yazın..."
            }
            className="w-full bg-transparent text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none resize-y leading-relaxed"
          />

          <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">{currentUser.name}</span>
              <span>({isTeacher ? "Öğretmen" : "Öğrenci"})</span>
              {!isTeacher && (
                <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 font-medium">
                  <Lock className="w-3 h-3 text-amber-600" />
                  Yazdığınız soru önce gizli iletilir; öğretmeniniz onaylayınca herkese açılır.
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting || !newQuestion.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting
                ? "Gönderiliyor..."
                : isTeacher
                ? "Soruyu Paylaş"
                : "Soruyu Gönder (Gizli)"}
            </button>
          </div>
        </div>
      </form>

      {/* Mesaj Listesi (Soru ve Yanıt Ağacı) */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
          Tartışma mesajları yükleniyor...
        </div>
      ) : threadList.length === 0 ? (
        <div className="bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl p-8 text-center">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Bu ders notu için henüz bir soru veya tartışma başlatılmamış.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            İlk soruyu sorarak tartışmayı siz başlatabilirsiniz!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {threadList.map(({ root, replies }) => {
            const isReplying = replyingToId === root.id;
            const canDeleteRoot =
              isTeacher || root.authorId === currentUser.id;

            return (
              <div
                key={root.id}
                className={`bg-white border rounded-2xl overflow-hidden transition-all shadow-sm ${
                  !root.isVisible
                    ? "border-amber-200 bg-amber-50/20"
                    : "border-slate-200"
                }`}
              >
                {/* Kök Mesaj (Soru) */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          root.authorRole === "teacher"
                            ? "bg-amber-100 text-amber-800 border border-amber-300"
                            : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {root.authorRole === "teacher" ? (
                          <ShieldCheck className="w-4 h-4" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900">
                            {root.authorName}
                          </span>
                          {root.authorRole === "teacher" && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              Öğretmen
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {new Date(root.createdAt).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Sağ Aksiyonlar: Öğretmen Onay / Görünürlük Anahtarı & Öğrenci Durum Rozeti & Silme */}
                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                      {/* Öğrenci kendi gizli sorusunu görüyorsa */}
                      {!root.isVisible && !isTeacher && root.authorId === currentUser.id && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-semibold">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          Öğretmen Onayı Bekliyor (Yalnızca siz görüyorsunuz)
                        </span>
                      )}

                      {/* Öğretmen için tek tıkla Onayla & Aç veya Gizle butonu */}
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleVisibility(root.id, root.isVisible)
                          }
                          title={
                            root.isVisible
                              ? "Mesajı Gizle (Yalnızca yazan öğrenci ve siz görürsünüz)"
                              : "Mesajı Onayla ve Herkese Görünür Yap"
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-sm ${
                            root.isVisible
                              ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
                              : "bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-200"
                          }`}
                        >
                          {root.isVisible ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Herkese Açık (Kapat)</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              <span>Onayla &amp; Herkese Aç</span>
                            </>
                          )}
                        </button>
                      )}

                      {canDeleteRoot && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(root.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Soruyu Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Soru İçeriği */}
                  <div className="text-xs sm:text-sm text-slate-800 leading-relaxed pl-10">
                    <SafeHtml html={root.content} />
                  </div>

                  {/* Cevapla Butonu */}
                  <div className="mt-3 pl-10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingToId(isReplying ? null : root.id);
                        setReplyContent("");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      <CornerDownRight className="w-3.5 h-3.5" />
                      {isReplying ? "İptal Et" : "Cevap Yaz"}
                    </button>

                    {replies.length > 0 && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        {replies.length} Yanıt
                      </span>
                    )}
                  </div>
                </div>

                {/* Yanıtlar Listesi */}
                {replies.length > 0 && (
                  <div className="bg-slate-50/70 border-t border-slate-100 divide-y divide-slate-100/80 px-5 py-3 space-y-3">
                    {replies.map((reply) => {
                      const canDeleteReply =
                        isTeacher || reply.authorId === currentUser.id;

                      return (
                        <div
                          key={reply.id}
                          className={`pt-3 first:pt-1 pl-4 sm:pl-8 border-l-2 ${
                            reply.authorRole === "teacher"
                              ? "border-amber-400 bg-amber-50/30 -mx-3 px-3 py-2.5 rounded-xl"
                              : "border-slate-200"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {reply.authorName}
                              </span>
                              {reply.authorRole === "teacher" && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                  <ShieldCheck className="w-3 h-3 text-amber-700" />
                                  Eğitmen Cevabı
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400">
                                ·{" "}
                                {new Date(reply.createdAt).toLocaleDateString(
                                  "tr-TR",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {!reply.isVisible && !isTeacher && reply.authorId === currentUser.id && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  Onay Bekliyor (Yalnızca siz)
                                </span>
                              )}

                              {isTeacher && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleVisibility(
                                      reply.id,
                                      reply.isVisible
                                    )
                                  }
                                  title={
                                    reply.isVisible
                                      ? "Cevabı Gizle"
                                      : "Cevabı Onayla ve Herkese Aç"
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                    reply.isVisible
                                      ? "text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200"
                                      : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                                  }`}
                                >
                                  {reply.isVisible ? (
                                    <>
                                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Açık</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                                      <span>Onayla &amp; Aç</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {canDeleteReply && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(reply.id)}
                                  className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                  title="Yanıtı Sil"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            <SafeHtml html={reply.content} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Yanıt Yazma Formu */}
                {isReplying && (
                  <form
                    onSubmit={(e) => handlePostMessage(e, root.id)}
                    className="p-4 bg-indigo-50/50 border-t border-indigo-100 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
                      <span>{root.authorName} adlı kullanıcının sorusuna cevap yazın:</span>
                      <button
                        type="button"
                        onClick={() => setReplyingToId(null)}
                        className="text-slate-500 hover:text-slate-800 text-[11px]"
                      >
                        Vazgeç
                      </button>
                    </div>

                    <textarea
                      required
                      rows={2}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder={
                        isTeacher
                          ? "Eğitmen olarak bu soruya detaylı ve açıklayıcı cevabınızı yazın..."
                          : "Bu soruya bildiğiniz cevabı veya fikrinizi yazın..."
                      }
                      className="w-full bg-white border border-indigo-200 rounded-xl p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting || !replyContent.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-sm"
                      >
                        <Send className="w-3 h-3" />
                        {submitting ? "Gönderiliyor..." : "Cevabı Yayınla"}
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
  );
}
