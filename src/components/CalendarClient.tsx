"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Assignment, PublicUser, Submission } from "@/lib/types";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  BookOpen,
  Filter,
} from "lucide-react";

type CalendarItem = Assignment & {
  courseTitle: string;
  mySubmission: Submission | null;
  totalSubmissions: number;
  enrolledStudentsCount: number;
};

const MONTH_NAMES = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

const DAY_HEADERS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

export function CalendarClient({
  items,
  user,
}: {
  items: CalendarItem[];
  user: PublicUser;
}) {
  const initialDate = useMemo(() => {
    if (items.length > 0) {
      const upcoming = items.find(
        (i) => new Date(i.dueDate).getTime() >= Date.now()
      );
      if (upcoming) return new Date(upcoming.dueDate);
      return new Date(items[0].dueDate);
    }
    return new Date();
  }, [items]);

  const [currentMonth, setCurrentMonth] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [filterStatus, setFilterStatus] = useState<
    "all" | "open" | "submitted" | "past"
  >("all");

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; // Pazartesi=0

  const calendarCells = useMemo(() => {
    const cells: { day: number | null; items: CalendarItem[] }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, items: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dayItems = items.filter((item) => {
        const dt = new Date(item.dueDate);
        return (
          dt.getFullYear() === year &&
          dt.getMonth() === month &&
          dt.getDate() === d
        );
      });
      cells.push({ day: d, items: dayItems });
    }
    return cells;
  }, [year, month, daysInMonth, firstDayOfWeek, items]);

  const now = Date.now();
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const isPast = new Date(item.dueDate).getTime() < now;
      const isSubmitted = Boolean(item.mySubmission);
      if (filterStatus === "open") return !isPast;
      if (filterStatus === "submitted") return isSubmitted;
      if (filterStatus === "past") return isPast;
      return true;
    });
  }, [items, filterStatus, now]);

  return (
    <div className="space-y-6">
      {/* Üst Başlık */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                İnteraktif Ödev Takvimi ve Teslim Planlayıcı
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                Farklılaştırıcı Özellik
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Kayıtlı derslerinizdeki ödevlerin son teslim tarihlerini aylık
              takvim üzerinde ve durum filtreli zaman çizelgesinde takip edin.
            </p>
          </div>
        </div>

        {/* Ay Değiştirici */}
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
            className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition-colors"
            title="Önceki Ay"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-xs sm:text-sm font-bold text-slate-800 min-w-[125px] text-center">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            type="button"
            onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
            className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition-colors"
            title="Sonraki Ay"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sol 7 Sütun: Aylık Takvim Izgarası */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {DAY_HEADERS.map((d) => (
              <div
                key={d}
                className="text-center text-xs font-bold text-slate-500 py-1.5"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (cell.day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[82px] rounded-xl bg-slate-50/50"
                  />
                );
              }

              const hasItems = cell.items.length > 0;
              return (
                <div
                  key={`day-${cell.day}`}
                  className={`min-h-[82px] rounded-xl border p-1.5 flex flex-col justify-between transition-colors ${
                    hasItems
                      ? "border-indigo-200 bg-indigo-50/30"
                      : "border-slate-200/70 bg-white"
                  }`}
                >
                  <span
                    className={`text-xs font-bold ${
                      hasItems ? "text-indigo-700" : "text-slate-600"
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="space-y-1 mt-1">
                    {cell.items.map((asg) => {
                      const isPast = new Date(asg.dueDate).getTime() < now;
                      const isSubmitted = Boolean(asg.mySubmission);
                      return (
                        <Link
                          key={asg.id}
                          href={`/odevler/${asg.id}`}
                          className={`block px-1.5 py-1 rounded text-[10px] font-semibold truncate ${
                            isSubmitted
                              ? "bg-emerald-600 text-white"
                              : isPast
                              ? "bg-rose-600 text-white"
                              : "bg-indigo-600 text-white"
                          }`}
                          title={`${asg.title} (${asg.courseTitle})`}
                        >
                          {asg.title}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              Açık / Yaklaşan Ödev
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              Teslim Edildi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              Süresi Geçti
            </span>
          </div>
        </div>

        {/* Sağ 5 Sütun: Filtrelenebilir Ödev Zaman Çizelgesi */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-indigo-600" />
              Ödev Zaman Çizelgesi ({filteredItems.length})
            </h2>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterStatus("all")}
                className={`px-2.5 py-1 rounded-lg ${
                  filterStatus === "all"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Tümü
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus("open")}
                className={`px-2.5 py-1 rounded-lg ${
                  filterStatus === "open"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Açık
              </button>
              {user.role === "student" && (
                <button
                  type="button"
                  onClick={() => setFilterStatus("submitted")}
                  className={`px-2.5 py-1 rounded-lg ${
                    filterStatus === "submitted"
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Teslim Edilen
                </button>
              )}
              <button
                type="button"
                onClick={() => setFilterStatus("past")}
                className={`px-2.5 py-1 rounded-lg ${
                  filterStatus === "past"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Süresi Geçen
              </button>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Seçili filtreye uygun ödev bulunamadı.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((asg) => {
                const isPast = new Date(asg.dueDate).getTime() < now;
                const isSubmitted = Boolean(asg.mySubmission);
                const isGraded =
                  asg.mySubmission && asg.mySubmission.score !== null;

                return (
                  <Link
                    key={asg.id}
                    href={`/odevler/${asg.id}`}
                    className="block p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
                          <BookOpen className="w-3 h-3" />
                          {asg.courseTitle}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                          {asg.title}
                        </h3>
                      </div>

                      {user.role === "student" ? (
                        isGraded ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold shrink-0">
                            {asg.mySubmission?.score} / {asg.maxScore}
                          </span>
                        ) : isSubmitted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            Teslim Edildi
                          </span>
                        ) : isPast ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-semibold shrink-0">
                            Süresi Geçti
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold shrink-0">
                            <Clock className="w-3 h-3" />
                            Açık
                          </span>
                        )
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold shrink-0">
                          {asg.totalSubmissions} / {asg.enrolledStudentsCount}{" "}
                          Teslim
                        </span>
                      )}
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Son Teslim:{" "}
                        <strong className="text-slate-700">
                          {new Date(asg.dueDate).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </strong>
                      </span>
                      <span>{asg.maxScore} Puan</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

