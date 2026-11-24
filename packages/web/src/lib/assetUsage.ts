/**
 * v0.12.1：地图编辑器里「最近常用」的资源。放在 localStorage，按**地图**分开 ——
 * 每张图在用哪些素材是它自己的习惯，换一张图应当从空白开始记。
 */
export interface AssetUsageEntry {
  id: number;
  /** 放置次数；排序先看它。 */
  count: number;
  /** 最近一次放置的时间戳；次数相同时看它。 */
  last: number;
}

const STORAGE_PREFIX = 'loredoku.asset-usage';
const MAX_ENTRIES = 40;

function storageKey(mapId: number): string {
  return `${STORAGE_PREFIX}.${mapId}`;
}

/** 读不出合法条目时返回空（不抛错，编辑器不该因为缓存坏掉而开不了）。 */
export function readAssetUsage(mapId: number): AssetUsageEntry[] {
  try {
    const raw = window.localStorage.getItem(storageKey(mapId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is AssetUsageEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        Number.isInteger((entry as AssetUsageEntry).id) &&
        Number.isFinite((entry as AssetUsageEntry).count) &&
        Number.isFinite((entry as AssetUsageEntry).last),
    );
  } catch {
    return [];
  }
}

/** 记一次放置，返回新列表（顺手裁掉太老的条目）。 */
export function recordAssetUsage(mapId: number, assetId: number): AssetUsageEntry[] {
  const now = Date.now();
  const entries = readAssetUsage(mapId);
  const existing = entries.find((entry) => entry.id === assetId);
  const next = existing
    ? entries.map((entry) =>
        entry.id === assetId ? { ...entry, count: entry.count + 1, last: now } : entry,
      )
    : [...entries, { id: assetId, count: 1, last: now }];
  const trimmed = rankAssetUsage(next, MAX_ENTRIES);
  try {
    window.localStorage.setItem(storageKey(mapId), JSON.stringify(trimmed));
  } catch {
    // 存不下就只在内存里排序，不影响放置本身。
  }
  return trimmed;
}

/** 次数多的在前，次数一样看最近用的。 */
export function rankAssetUsage(entries: AssetUsageEntry[], limit: number): AssetUsageEntry[] {
  return [...entries].sort((a, b) => b.count - a.count || b.last - a.last).slice(0, limit);
}
