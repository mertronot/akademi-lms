"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RichTextEditor } from "@/components/RichTextEditor";
import { BookOpen, ArrowLeft, Save } from "lucide-react";

export function NewCourseClient() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, shortDescription, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ders oluşturulamadı.");
        return;
      }
      router.push(`/dersler/${data.course.id}`);
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dersler"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Ders Listesine Dön
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Yeni Ders Aç</h1>
            <p className="text-xs text-slate-500">
              Modül 2 — Başlık, kısa açıklama ve biçimli metin editörüyle
              yazılmış ders içeriğiyle yeni ders oluşturun.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ders Başlığı
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: YZ-301 Derin Öğrenme ve Sinir Ağları"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kısa Açıklama (Ders listesinde herkes tarafından görülür)
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Dersin kapsamını 1-2 cümleyle özetleyin..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ders İçeriği (Biçimli Metin Editörü — Yalnızca kayıtlı öğrencilere
              ve dersin öğretmenine açılır)
            </label>
            <RichTextEditor
              value={content}
              onChange={setContent}
              placeholder="Dersin haftalık konularını, hedeflerini ve kaynak bağlantılarını biçimli olarak yazın..."
              minHeight="240px"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/dersler"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
            >
              İptal
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? "Oluşturuluyor..." : "Dersi Oluştur"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

