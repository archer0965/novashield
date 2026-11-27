"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, Grid2x2 } from "lucide-react";
import {
  NOVAOS_LEGAL,
  NOVAOS_LINE_ID,
  NOVAOS_LINE_URL,
  NOVAOS_MATRIX,
} from "@/lib/novaos-trust";

/**
 * Compact NovaOS ecosystem switcher so Nova商譽寶 sits seamlessly inside
 * the 拓新雲端 NovaOS product family.
 */
export function NovaOsEcosystemMenu() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-300 hover:bg-amber-50 sm:text-sm"
      >
        <Grid2x2 className="h-3.5 w-3.5" />
        <span>NovaOS 旗下網站</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <p className="px-2.5 py-1.5 text-[11px] font-bold tracking-wide text-slate-400">
            拓新雲端 NovaOS 產品矩陣
          </p>
          <div className="space-y-0.5">
            {NOVAOS_MATRIX.map((item) => {
              const isCurrent = item.id === "novashield";
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target={isCurrent ? undefined : "_blank"}
                  rel={isCurrent ? undefined : "noopener noreferrer"}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                    isCurrent
                      ? "bg-amber-50 text-amber-900"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold">
                      {item.name}
                      {isCurrent ? "（目前）" : ""}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.role}</p>
                  </div>
                  {!isCurrent ? (
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  ) : null}
                </a>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-2.5 pt-2 text-[11px] font-semibold">
            <a
              href={NOVAOS_LEGAL.memberCenter}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 hover:underline"
            >
              NovaOS 會員中心
            </a>
            <a
              href={NOVAOS_LINE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:underline"
            >
              LINE 客服 {NOVAOS_LINE_ID}
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
