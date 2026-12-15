import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

interface ForbiddenViewProps {
  title?: string;
  message?: string;
  backHref?: string;
  backLabel?: string;
}

/**
 * Ortak Kural 3: Yetki sunucuda denetlenir.
 * Öğrenci hesabıyla öğretmene ait bir sayfanın veya kaydın doğrudan açılması
 * durumunda gösterilen 403 Yetkisiz Erişim ekranı.
 */
export function ForbiddenView({
  title = "403 — Yetkisiz Erişim Engellendi",
  message = "Bu sayfayı görüntülemek veya bu işlemi gerçekleştirmek için yetkiniz bulunmamaktadır. Yetki kuralları sunucu tarafında denetlenmektedir.",
  backHref = "/",
  backLabel = "Ana Sayfaya Dön",
}: ForbiddenViewProps) {
  return (
    <div className="max-w-xl mx-auto my-12 bg-white border border-rose-200 rounded-2xl p-8 text-center shadow-sm">
      <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
        <ShieldAlert className="w-8 h-8" />
      </div>
      <h1 className="text-xl font-bold text-slate-900 mb-2">{title}</h1>
      <p className="text-sm text-slate-600 leading-relaxed mb-6">{message}</p>
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {backLabel}
      </Link>
    </div>
  );
}

