"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PublicUser } from "@/lib/types";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SafeHtml } from "@/components/SafeHtml";
import { UserCircle, Save, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";

export function ProfileClient({ initialUser }: { initialUser: PublicUser }) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser>(initialUser);
  const [name, setName] = useState(initialUser.name);
  const [about, setAbout] = useState(initialUser.about || "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, about }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Profil güncellenemedi.",
        });
        return;
      }
      setUser(data.user);
      setAbout(data.user.about);
      setMessage({
        type: "success",
        text: "Profil bilgileriniz ve biçimli 'Hakkında' alanınız başarıyla kaydedildi.",
      });
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Sunucu hatası oluştu." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (res.ok) {
        router.push("/giris");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Üst Profil Özeti Kartı */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <UserCircle className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">{user.name}</h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    user.role === "teacher"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {user.role === "teacher" ? "Öğretmen" : "Öğrenci"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Kayıt Tarihi:{" "}
            {new Date(user.createdAt).toLocaleDateString("tr-TR", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>

        {/* Mevcut Hakkında Alanının Güvenli Gösterimi */}
        <div className="mt-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Hakkında (Biçimli Görünüm)
          </h2>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <SafeHtml html={user.about} />
          </div>
        </div>
      </div>

      {/* Profil Düzenleme Formu (Modül 1: Üye adını ve editörle "hakkında" alanını düzenler) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-1">
          Profil Bilgilerini Düzenle
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          Adınızı ve biçimli metin editörüyle &quot;Hakkında&quot; alanınızı
          güncelleyebilirsiniz.
        </p>

        {message && (
          <div
            className={`mb-4 p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ad Soyad
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hakkında (Biçimli Metin Editörü — Kural 1)
            </label>
            <RichTextEditor
              value={about}
              onChange={setAbout}
              placeholder="Kendinizden, ilgi alanlarınızdan ve projelerinizden biçimli metin olarak bahsedin..."
              minHeight="160px"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
            </button>
          </div>
        </form>
      </div>

      {/* Hesap Silme Alanı (Modül 1: Üye kendi hesabını siler) */}
      <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-rose-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Hesabı Kalıcı Olarak Sil
            </h3>
            <p className="text-xs text-rose-700 mt-1">
              Hesabınızı sildiğinizde oturumunuz kapatılır ve hesabınıza bağlı
              kayıtlar (ders katılımları, teslimler vb.) güvenli şekilde
              temizlenir.
            </p>
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-300 text-rose-700 text-xs font-semibold hover:bg-rose-100 shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              Hesabımı Sil
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                {deleting ? "Siliniyor..." : "Evet, Hesabımı Sil"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-medium"
              >
                İptal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

