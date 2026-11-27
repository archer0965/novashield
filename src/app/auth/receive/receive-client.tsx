"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toSafeLocalPath } from "@/lib/novaos-trust";

/**
 * Receives cross-site returns from NovaOS Hub (/auth/handoff → /auth/receive).
 * Clears any hash tokens immediately from browser history and navigates to the safe local target.
 */
export function ReceiveClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const nextPath = toSafeLocalPath(searchParams.get("next"), "/admin");
    if (typeof window !== "undefined") {
      try {
        const hash = window.location.hash.replace(/^#/, "");
        if (hash) {
          const hp = new URLSearchParams(hash);
          const hasToken = Boolean(hp.get("access_token"));
          if (hasToken) {
            window.sessionStorage.setItem("novaos_linked", "1");
          }
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}`,
          );
        }
      } catch {
        /* ignore storage/history errors */
      }
    }
    router.replace(nextPath);
  }, [router, searchParams]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm text-slate-600">
      已完成 NovaOS 帳號導向，正在前往 Nova商譽寶…
    </div>
  );
}
