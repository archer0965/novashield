"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_RATING_CATEGORIES,
  MOCK_SHOPS,
  createFallbackShopConfig,
  getInitialShopConfig,
} from "./mockData";
import type { ShopConfig } from "./types";

const STORAGE_KEY = "novashield:shops:v4";
const SYNC_EVENT = "novashield:shops-updated";

function normalizeShopConfig(
  shopId: string,
  partial?: Partial<ShopConfig>,
): ShopConfig {
  const base = getInitialShopConfig(shopId);
  if (!partial) {
    return base;
  }

  const rawCategories = Array.isArray(partial.ratingCategories)
    ? partial.ratingCategories
        .map((c) => (typeof c === "string" ? c.trim() : ""))
        .filter(Boolean)
    : base.ratingCategories;

  const plan =
    partial.plan === "FREE" || partial.plan === "PRO" ? partial.plan : base.plan;

  const thresholdRaw =
    typeof partial.thresholdStar === "number"
      ? Math.round(partial.thresholdStar)
      : base.thresholdStar;

  return {
    ...base,
    ...partial,
    shopId,
    plan,
    thresholdStar: Math.max(2, Math.min(5, thresholdRaw)),
    ratingCategories:
      rawCategories.length > 0 ? rawCategories : [...DEFAULT_RATING_CATEGORIES],
    logoUrl: partial.logoUrl ?? base.logoUrl ?? "",
    brandColor: partial.brandColor || base.brandColor || "#F59E0B",
    lineId: partial.lineId ?? base.lineId,
    emailNotification: partial.emailNotification ?? base.emailNotification,
    emailFormEndpoint: partial.emailFormEndpoint ?? base.emailFormEndpoint ?? "",
    ratingMode:
      partial.ratingMode === "single" || partial.ratingMode === "multi"
        ? partial.ratingMode
        : plan === "FREE"
          ? "single"
          : "multi",
  };
}

export function readShopsFromStorage(): Record<string, ShopConfig> {
  const defaults: Record<string, ShopConfig> = {};
  for (const id of Object.keys(MOCK_SHOPS)) {
    defaults[id] = normalizeShopConfig(id);
  }

  if (typeof window === "undefined") {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Record<string, Partial<ShopConfig>>;
    const merged: Record<string, ShopConfig> = { ...defaults };
    for (const [id, entry] of Object.entries(parsed)) {
      merged[id] = normalizeShopConfig(id, entry);
    }
    return merged;
  } catch {
    return defaults;
  }
}

export function writeShopsToStorage(shops: Record<string, ShopConfig>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shops));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredShopById(shopId: string): ShopConfig {
  const all = readShopsFromStorage();
  return all[shopId] ?? normalizeShopConfig(shopId);
}

export function saveShopToStorage(config: ShopConfig): Record<string, ShopConfig> {
  const all = readShopsFromStorage();
  all[config.shopId] = normalizeShopConfig(config.shopId, config);
  writeShopsToStorage(all);
  return all;
}

export function resetShopInStorage(shopId: string): ShopConfig {
  const defaultConfig = MOCK_SHOPS[shopId]
    ? normalizeShopConfig(shopId)
    : createFallbackShopConfig(shopId);
  saveShopToStorage(defaultConfig);
  return defaultConfig;
}

export function usePersistedShop(shopId: string, initialShop: ShopConfig) {
  const [shop, setShop] = useState<ShopConfig>(initialShop);
  const [hydrated, setHydrated] = useState(false);

  const refresh = useCallback(() => {
    setShop(getStoredShopById(shopId));
    setHydrated(true);
  }, [shopId]);

  useEffect(() => {
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === STORAGE_KEY) {
        refresh();
      }
    };
    const onCustomSync = () => refresh();

    window.addEventListener("storage", onStorage);
    window.addEventListener(SYNC_EVENT, onCustomSync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SYNC_EVENT, onCustomSync);
    };
  }, [refresh]);

  return { shop, hydrated };
}

export function useShopStore(initialShopId: string) {
  const [shops, setShops] = useState<Record<string, ShopConfig>>(MOCK_SHOPS);
  const [selectedShopId, setSelectedShopId] = useState<string>(initialShopId);
  const [draft, setDraft] = useState<ShopConfig>(() =>
    getInitialShopConfig(initialShopId),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = readShopsFromStorage();
    setShops(loaded);
    setDraft(loaded[selectedShopId] ?? createFallbackShopConfig(selectedShopId));
    setHydrated(true);
  }, [selectedShopId]);

  const selectShop = useCallback((shopId: string) => {
    setSelectedShopId(shopId);
    const loaded = readShopsFromStorage();
    setShops(loaded);
    setDraft(loaded[shopId] ?? createFallbackShopConfig(shopId));
  }, []);

  const persistShop = useCallback((nextConfig: ShopConfig) => {
    const normalized = normalizeShopConfig(nextConfig.shopId, nextConfig);
    const updatedAll = saveShopToStorage(normalized);
    setShops(updatedAll);
    setDraft(normalized);
    return normalized;
  }, []);

  const resetSelectedShop = useCallback(() => {
    const restored = resetShopInStorage(selectedShopId);
    setShops(readShopsFromStorage());
    setDraft(restored);
    return restored;
  }, [selectedShopId]);

  const createOrSwitchShop = useCallback((shopId: string) => {
    const existing = readShopsFromStorage()[shopId];
    const target = existing ?? createFallbackShopConfig(shopId);
    const updatedAll = saveShopToStorage(target);
    setShops(updatedAll);
    setSelectedShopId(shopId);
    setDraft(target);
    return target;
  }, []);

  return {
    shops,
    selectedShopId,
    draft,
    hydrated,
    setDraft,
    selectShop,
    persistShop,
    resetSelectedShop,
    createOrSwitchShop,
  };
}
