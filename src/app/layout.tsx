import type { Metadata } from "next";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "AkademiLMS — Yazılım ve Yapay Zekâ E-Öğrenme Ortamı",
  description:
    "BTÖ-303 Ara Uygulama 5 — Beş modüllü e-öğrenme ve ders yönetim ortamı",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="tr">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar user={user} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
            <span>
              <strong>AkademiLMS</strong> · Yazılım ve Yapay Zekâ Akademisi E-Öğrenme Platformu
            </span>
            <span>BTÖ-303 · Ara Uygulama 5 · Beş Modüllü LMS</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

