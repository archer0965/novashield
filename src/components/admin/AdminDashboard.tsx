"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Crown,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Store,
  Zap,
} from "lucide-react";
import { ShopSettingsForm } from "./ShopSettingsForm";
import { LineConfigPanel } from "./LineConfigPanel";
import { QrCodeShareCard } from "./QrCodeShareCard";
import { LivePhonePreview } from "./LivePhonePreview";
import { PricingSection } from "./PricingSection";
import { DEFAULT_RATING_CATEGORIES } from "@/lib/mockData";
import { useShopStore } from "@/lib/shopStore";
import type { PlanTier, ShopConfig } from "@/lib/types";
import { normalizeLineOfficialId, sanitizeShopId } from "@/lib/validation";

export function AdminDashboard() {
  const searchParams = useSearchParams();
  const queryShop = searchParams.get("shop");
  const initialShopId =
    queryShop && sanitizeShopId(queryShop)
      ? sanitizeShopId(queryShop)!
      : "shop123";

  const {
    shops,
    selectedShopId,
    draft: config,
    setDraft: setConfig,
    selectShop,
    persistShop,
    resetSelectedShop,
    createOrSwitchShop,
  } = useShopStore(initialShopId);

  const [newShopIdInput, setNewShopIdInput] = useState("");
  const [showNewShopInput, setShowNewShopInput] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"settings" | "preview">("settings");

  function showToast(message: string) {
    setSaveToast(message);
    setTimeout(() => setSaveToast(null), 3200);
  }

  async function handleSelectPlan(plan: PlanTier) {
    const next: ShopConfig =
      plan === "FREE"
        ? {
            ...config,
            plan: "FREE",
            ratingMode: "single",
            thresholdStar: 4,
          }
        : {
            ...config,
            plan: "PRO",
            ratingMode: "multi",
            lineId: config.lineId || `@${config.shopId}`,
            ratingCategories:
              config.ratingCategories.length < 2
                ? [...DEFAULT_RATING_CATEGORIES]
                : config.ratingCategories,
          };
    const { synced } = await persistShop(next);
    const planMessage =
      plan === "PRO"
        ? "已切換至專業版 ($199/月)：解鎖 LINE 即時私訊引導、多維度評分與品牌客製化"
        : "已切換至免費版 ($0)：僅保留單一總體星等與 Email 客訴通知，進階功能已鎖定";
    showToast(
      synced
        ? `${planMessage}（已儲存至雲端資料庫）。`
        : `${planMessage}（僅儲存於本機，雲端同步失敗）。`,
    );
  }

  async function handleSave() {
    const normalized: ShopConfig = {
      ...config,
      lineId:
        config.plan === "PRO"
          ? normalizeLineOfficialId(config.lineId) || `@${config.shopId}`
          : config.lineId,
    };
    const { synced } = await persistShop(normalized);
    showToast(
      synced
        ? "門市設定已儲存至雲端資料庫，所有裝置的顧客評分頁將同步顯示。"
        : "雲端同步失敗，設定僅保留於本機瀏覽器。請確認 Vercel Postgres 已連接至此專案。",
    );
  }

  async function handleResetDefaults() {
    const { synced } = await resetSelectedShop();
    showToast(
      synced
        ? "已還原為預設示範門市資料，並同步至雲端資料庫。"
        : "已還原為預設示範門市資料（僅本機，雲端同步失敗）。",
    );
  }

  async function handleCreateCustomShop() {
    const cleaned = sanitizeShopId(newShopIdInput);
    if (!cleaned) {
      showToast("門市代碼僅限英數字、底線與連字號（例如：cafe02）。");
      return;
    }
    const { synced } = await createOrSwitchShop(cleaned);
    setNewShopIdInput("");
    setShowNewShopInput(false);
    showToast(
      synced
        ? `已建立並切換至門市代碼：${cleaned}（已寫入雲端資料庫）`
        : `已建立並切換至門市代碼：${cleaned}（雲端同步失敗，僅本機）`,
    );
  }

  const shopList = Object.values(shops);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                店家管理後台
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  config.plan === "PRO"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {config.plan === "PRO" ? (
                  <>
                    <Crown className="h-3 w-3" />
                    專業版 PRO ($199/月)
                  </>
                ) : (
                  <>
                    <Zap className="h-3 w-3" />
                    免費版 FREE ($0)
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              所有門市設定自動透過 localStorage 持久化儲存，重新整理或切換至 /feedback/[shopId] 即時同步
            </p>
          </div>

          {/* Plan Toggle Pill for Instant FREE/PRO Simulation */}
          <div className="inline-flex self-start rounded-xl bg-slate-100 p-1 sm:self-auto">
            <button
              type="button"
              onClick={() => handleSelectPlan("FREE")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                config.plan === "FREE"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>免費版 $0</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPlan("PRO")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                config.plan === "PRO"
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>專業版 $199/月</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <Store className="h-4 w-4 text-slate-500" />
              <select
                aria-label="切換門市"
                value={selectedShopId}
                onChange={(e) => selectShop(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none sm:text-sm"
              >
                {shopList.map((item) => (
                  <option key={item.shopId} value={item.shopId}>
                    {item.shopName} ({item.shopId} · {item.plan})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowNewShopInput((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>新增門市</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>重設</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600 active:scale-[0.99] sm:text-sm"
            >
              <Save className="h-4 w-4" />
              <span>儲存設定</span>
            </button>
          </div>
        </div>
      </div>

      {showNewShopInput && (
        <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center">
          <span className="text-xs font-bold text-amber-900">
            建立新門市代碼（shopId）：
          </span>
          <input
            type="text"
            value={newShopIdInput}
            onChange={(e) => setNewShopIdInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCreateCustomShop();
              }
            }}
            placeholder="例如：cafe02 或 ramen-taipei"
            className="flex-1 rounded-xl border border-amber-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCreateCustomShop}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            建立並編輯
          </button>
        </div>
      )}

      {saveToast && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-2xs"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("settings")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            mobileTab === "settings"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>門市設定</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
            mobileTab === "preview"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600"
          }`}
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>顧客端即時預覽</span>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Settings */}
        <div
          className={`space-y-5 lg:col-span-7 ${
            mobileTab === "preview" ? "hidden lg:block" : "block"
          }`}
        >
          <QrCodeShareCard shopId={config.shopId} shopName={config.shopName} />

          <LineConfigPanel
            config={config}
            onLineIdChange={(lineId) => setConfig({ ...config, lineId })}
            onUpgradeToPro={() => handleSelectPlan("PRO")}
          />

          <ShopSettingsForm
            config={config}
            onChange={setConfig}
            onUpgradeToPro={() => handleSelectPlan("PRO")}
          />
        </div>

        {/* Right: Sticky Mobile Live Preview */}
        <div
          className={`lg:col-span-5 ${
            mobileTab === "settings" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="lg:sticky lg:top-20">
            <LivePhonePreview config={config} />
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="mt-8">
        <PricingSection
          activePlan={config.plan}
          onSelectPlan={handleSelectPlan}
          compact
        />
      </div>
    </div>
  );
}
