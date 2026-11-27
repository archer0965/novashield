import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { MerchantTermsSection } from "@/components/legal/MerchantTermsSection";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-500">
            正在載入店家管理後台...
          </div>
        }
      >
        <AdminDashboard />
      </Suspense>
      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <MerchantTermsSection />
      </div>
    </div>
  );
}
