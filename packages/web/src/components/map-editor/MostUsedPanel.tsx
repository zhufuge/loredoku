import { useMemo } from 'react';
import { MAP_LAYER_Z, type Asset } from '@loredoku/shared';
import { AssetThumbnail } from '@/components/asset/AssetThumbnail';
import type { AssetUsageEntry } from '@/lib/assetUsage';

interface MostUsedPanelProps {
  assets: Asset[];
  entries: AssetUsageEntry[];
  selectedAssetId: number | null;
  onPick: (asset: Asset) => void;
}

const MAX_TILES = 8;

/** 画布内部图层到 46（鼠标光标框）为止，卡片得压在所有画布层之上。 */
const PANEL_Z = MAP_LAYER_Z.mouseCursorBox + 1;

/**
 * v0.12.1：浮在编辑区左上角（资源面板右边）的「最近常用」。一列正方形缩略图，
 * 点一下即选中并进入放置；选中态只跟工具栏走，不点亮左侧调色板。
 */
export function MostUsedPanel({
  assets,
  entries,
  selectedAssetId,
  onPick,
}: MostUsedPanelProps): JSX.Element | null {
  const items = useMemo(() => {
    const byId = new Map(assets.map((asset) => [asset.id, asset]));
    const picked: Asset[] = [];
    for (const entry of entries) {
      const asset = byId.get(entry.id);
      if (asset) picked.push(asset);
      if (picked.length >= MAX_TILES) break;
    }
    return picked;
  }, [assets, entries]);

  if (items.length === 0) return null;

  return (
    <div
      className="pointer-events-auto absolute left-3 top-3 w-24 overflow-hidden rounded-lg border bg-background shadow-float"
      style={{ zIndex: PANEL_Z }}
    >
      <p className="border-b px-1.5 py-1 text-2xs font-medium text-muted-foreground">最近常用</p>
      <div className="flex max-h-[calc(100dvh-9rem)] flex-col gap-1 overflow-y-auto p-1">
        {items.map((asset) => {
          const look = asset.variants[0];
          const selected = asset.id === selectedAssetId;
          return (
            <button
              key={asset.id}
              type="button"
              title={asset.name}
              aria-label={`选择资源 ${asset.name}`}
              aria-pressed={selected}
              onClick={() => onPick(asset)}
              className={`block w-full cursor-pointer overflow-hidden rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                selected ? 'border-2 border-primary' : 'border-border hover:border-primary/60'
              }`}
            >
              {look ? (
                <AssetThumbnail
                  appearance={look}
                  name={asset.name}
                  className="aspect-square w-full rounded-none border-0 object-cover"
                />
              ) : (
                <span className="flex aspect-square w-full items-center justify-center bg-muted/40 text-2xs text-muted-foreground">
                  无
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
