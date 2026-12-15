"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  LogIn,
  KeyRound,
  UserCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Giriş yapılamadı.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Sunucu ile bağlantı kurulamadı.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const fillAndLoginDemo = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    await performLogin(demoEmail, demoPass);
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-6">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Sol: Giriş Formu */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  AkademiLMS Giriş
                </h1>
                <p className="text-xs text-slate-500">
                  Yazılım ve Yapay Zekâ E-Öğrenme Ortamı
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E-posta Adresi
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@demo.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Şifre
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 transition-colors shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
              </button>
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              Henüz hesabınız yok mu?{" "}
              <Link
                href="/kayit"
                className="text-indigo-600 font-semibold hover:underline"
              >
                Yeni Öğrenci Kaydı Oluşturun
              </Link>
            </p>
          </div>
        </div>

        {/* Sağ: Yönerge Gereği Giriş Yapmadan Görülebilen Demo Hesaplar */}
        <div className="lg:col-span-6 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-medium mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Değerlendirme &amp; Demo Hesapları
            </div>
            <h2 className="text-lg font-bold mb-2">
              Hazır Demo Hesap Bilgileri
            </h2>
            <p className="text-xs text-indigo-200 leading-relaxed mb-5">
              Uygulamayı öğretmen ve öğrenci rolleriyle hemen test etmek için
              aşağıdaki demo hesap bilgilerini kullanabilir veya{" "}
              <strong>Tek Tıkla Giriş</strong> butonlarına basabilirsiniz.
            </p>

            {/* Demo Hesaplar Tablosu */}
            <div className="bg-white/10 backdrop-blur rounded-xl border border-white/15 overflow-hidden mb-5">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/15 bg-white/5 text-indigo-200">
                    <th className="py-2.5 px-3 font-semibold">Rol</th>
                    <th className="py-2.5 px-3 font-semibold">E-posta</th>
                    <th className="py-2.5 px-3 font-semibold">Şifre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-3 px-3 font-semibold text-amber-300">
                      Öğretmen
                    </td>
                    <td className="py-3 px-3 font-mono select-all">
                      ogretmen@demo.com
                    </td>
                    <td className="py-3 px-3 font-mono select-all">Demo1234</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-semibold text-emerald-300">
                      Öğrenci
                    </td>
                    <td className="py-3 px-3 font-mono select-all">
                      ogrenci@demo.com
                    </td>
                    <td className="py-3 px-3 font-mono select-all">Demo1234</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Hızlı Giriş Butonları */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  fillAndLoginDemo("ogretmen@demo.com", "Demo1234")
                }
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs hover:bg-amber-300 transition-colors shadow-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                Öğretmen Demo Girişi
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => fillAndLoginDemo("ogrenci@demo.com", "Demo1234")}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-400 text-slate-950 font-semibold text-xs hover:bg-emerald-300 transition-colors shadow-sm"
              >
                <UserCheck className="w-4 h-4" />
                Öğrenci Demo Girişi
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-indigo-200">
            <KeyRound className="w-4 h-4 shrink-0 text-indigo-300" />
            <span>
              Örnek dersler, ödevler, teslimler, duyurular ve ödev takvimi demo
              hesaplarda hazır yüklüdür.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

