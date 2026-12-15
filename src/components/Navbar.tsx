"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PublicUser } from "@/lib/types";
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Award,
  Users,
  PlusCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react";

export function Navbar({ user }: { user: PublicUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!user) return null;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/giris");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const shortName = user.name.split(" (")[0];

  const navItems = [
    {
      href: "/",
      label: "Ana Sayfa",
      icon: LayoutDashboard,
      roles: ["teacher", "student"],
    },
    {
      href: "/dersler",
      label: "Dersler",
      icon: BookOpen,
      roles: ["teacher", "student"],
    },
    {
      href: "/dersler/yeni",
      label: "Ders Aç",
      icon: PlusCircle,
      roles: ["teacher"],
    },
    {
      href: "/takvim",
      label: "Takvim",
      icon: CalendarDays,
      roles: ["teacher", "student"],
    },
    {
      href: "/notlarim",
      label: "Notlarım",
      icon: Award,
      roles: ["student"],
    },
    {
      href: "/uyeler",
      label: "Üyeler",
      icon: Users,
      roles: ["teacher"],
    },
  ].filter((item) => item.roles.includes(user.role));

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {/* Sol: Sadece AkademiLMS Adı + Menü */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-indigo-700 font-bold text-base tracking-tight hover:opacity-90"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span>AkademiLMS</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    (item.href !== "/dersler" &&
                      pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sağ: Header İçinde Tıklanabilir Öğrenci/Öğretmen Kartı + Çıkış */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/profil"
            title="Profilimi Düzenle"
            className={`flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full border transition-colors ${
              pathname === "/profil"
                ? "bg-indigo-50 border-indigo-200"
                : "bg-slate-50 border-slate-200/90 hover:bg-slate-100"
            }`}
          >
            <div className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
              {shortName.charAt(0)}
            </div>
            <span className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
              {shortName}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                user.role === "teacher"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {user.role === "teacher" ? "Öğretmen" : "Öğrenci"}
            </span>
          </Link>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Çıkış Yap"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Mobil Menü Butonu */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Mobil Açılır Menü */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <Link
            href="/profil"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100"
          >
            <span className="text-xs font-bold text-slate-800">{shortName}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                user.role === "teacher"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {user.role === "teacher" ? "Öğretmen" : "Öğrenci"}
            </span>
          </Link>
          <nav className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full mt-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            Çıkış Yap
          </button>
        </div>
      )}
    </header>
  );
}
