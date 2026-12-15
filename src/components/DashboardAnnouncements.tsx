"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Announcement } from "@/lib/types";
import { SafeHtml } from "@/components/SafeHtml";
import { ChevronDown, ExternalLink } from "lucide-react";

export function DashboardAnnouncements({
  announcements,
}: {
  announcements: Announcement[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (announcements.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 text-center text-xs text-slate-400">
        Henüz duyuru yok.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 overflow-hidden shadow-sm">
      {announcements.map((ann) => {
        const isOpen = openId === ann.id;
        return (
          <div key={ann.id} className="transition-colors">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : ann.id)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold truncate max-w-[180px]">
                    {ann.courseTitle}
                  </span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(ann.createdAt).toLocaleDateString("tr-TR", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                  {ann.title}
                </p>
              </div>

              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                  isOpen ? "rotate-180 text-indigo-600" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-4 pb-4 pt-1 bg-slate-50/60 border-t border-slate-100">
                <div className="text-xs text-slate-700 bg-white border border-slate-200/70 rounded-xl p-3.5">
                  <SafeHtml html={ann.content} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{ann.authorName}</span>
                  <Link
                    href={`/dersler/${ann.courseId}`}
                    className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
                  >
                    Derse Git
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
