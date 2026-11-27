import { Suspense } from "react";
import { ReceiveClient } from "./receive-client";

export const metadata = {
  title: "返回 Nova商譽寶｜NovaOS 拓新雲端",
};

export default function AuthReceivePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm text-slate-500">
          正在返回 Nova商譽寶…
        </div>
      }
    >
      <ReceiveClient />
    </Suspense>
  );
}
