import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Asset, AssetVariant } from '@loredoku/shared';
import { EditorCanvas } from './EditorCanvas';
import { resolveMapStyle } from '@/lib/mapStyle';
import type { CellMap } from '@/lib/hitTest';

vi.mock('@/hooks/useThemes', () => ({
  useRulerSymbolsByCode: () => () => ({ columnSymbol: 'C', rowSymbol: 'R' }),
}));

/**
 * 放置工具按下之后拖动要连续摆；拖动已放好的物品时原格腾空、画一只跟着指针的幽灵。
 * 两条都走 `pointerdown → pointermove → pointerup`，所以直接拿真实画布驱动。
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const GRID_SIZE = 6;

function rect(width: number, height: number): DOMRect {
  return {
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function asset(id: number): { asset: Asset; variant: AssetVariant } {
  const variant: AssetVariant = {
    id: id * 10,
    assetId: id,
    name: '形态',
    sortOrder: 0,
    fitMode: 'cover',
    imagePath: 'assets/p.png',
    imageUrl: '/uploads/p.png',
    imageThumbUrl: '/uploads/p.png',
    bgColor: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const item: Asset = {
    id,
    code: `item_${id}`,
    name: `Asset ${id}`,
    type: 'item',
    blocking: true,
    isActive: true,
    variants: [variant],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  return { asset: item, variant };
}

function pointer(target: Element, type: string, clientX: number, clientY: number): void {
  act(() => {
    target.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY }),
    );
  });
}

describe('EditorCanvas — 连续放置与物品跟手拖动（v0.12.1）', () => {
  let container: HTMLDivElement;
  let root: Root;
  let cellSize: number;
  let onPlaceItem: ReturnType<typeof vi.fn>;
  let onMoveItem: ReturnType<typeof vi.fn>;
  let cells: CellMap;
  let originalRect: () => DOMRect;
  const pair = asset(2);
  const assetsById = new Map<number, Asset>([[pair.asset.id, pair.asset]]);

  function render(props: { pendingVariant: { asset: Asset; variant: AssetVariant } | null }): void {
    act(() => {
      root.render(
        <EditorCanvas
          gridSize={GRID_SIZE}
          cells={cells}
          assetsById={assetsById}
          regions={[]}
          style={resolveMapStyle(undefined)}
          selectedRegionId={null}
          zoom={1}
          pan={{ x: 0, y: 0 }}
          selection={null}
          activeTool="select"
          spaceHeld={false}
          showRulers={false}
          themeCode="test"
          pendingVariant={props.pendingVariant}
          regionDraftSelection={new Set<string>()}
          highlight={null}
          onAutoCellSize={(next) => {
            cellSize = next;
          }}
          onSelect={vi.fn()}
          onSelectRegion={vi.fn()}
          onDraftAdd={vi.fn()}
          onDraftRemove={vi.fn()}
          onDraftClear={vi.fn()}
          onToggleRegionCell={vi.fn()}
          onPlaceItem={onPlaceItem}
          onMoveItem={onMoveItem}
          onErase={vi.fn()}
          onZoom={vi.fn()}
          onPan={vi.fn()}
        />,
      );
    });
  }

  const canvasNode = (): HTMLElement => container.firstElementChild as HTMLElement;
  const cellX = (x: number): number => (x + 0.5) * cellSize;

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = () => rect(900, 700);
    cellSize = 0;
    cells = new Map();
    onPlaceItem = vi.fn();
    onMoveItem = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    vi.unstubAllGlobals();
  });

  it('按住拖过新格就连续放，回不到走过的格子', () => {
    render({ pendingVariant: pair });
    expect(cellSize).toBeGreaterThan(0);

    pointer(canvasNode(), 'pointerdown', cellX(0), cellX(0));
    expect(onPlaceItem).toHaveBeenLastCalledWith({ x: 0, y: 0 }, 1, 1, true);
    expect(onPlaceItem).toHaveBeenCalledTimes(1);

    pointer(canvasNode(), 'pointermove', cellX(1), cellX(0));
    expect(onPlaceItem).toHaveBeenLastCalledWith({ x: 1, y: 0 }, 1, 1, true);
    expect(onPlaceItem).toHaveBeenCalledTimes(2);

    // 同一格上来回晃不该重复摆。
    pointer(canvasNode(), 'pointermove', cellX(1), cellX(0));
    expect(onPlaceItem).toHaveBeenCalledTimes(2);

    pointer(canvasNode(), 'pointermove', cellX(2), cellX(0));
    expect(onPlaceItem).toHaveBeenCalledTimes(3);
    pointer(canvasNode(), 'pointerup', cellX(2), cellX(0));
  });

  it('拖已放好的物品：原格腾空、画面上只留一只跟着指针的幽灵，松手才换位', () => {
    cells.set('0,0', { item: { assetId: pair.asset.id, variantId: pair.variant.id, w: 1, h: 1 } });
    render({ pendingVariant: null });
    expect(cellSize).toBeGreaterThan(0);
    expect(container.querySelectorAll('img')).toHaveLength(1);

    pointer(canvasNode(), 'pointerdown', cellX(0), cellX(0));
    pointer(canvasNode(), 'pointermove', cellX(2), cellX(1));

    // 原格里的那张图不画了；幽灵是唯一一张。
    const ghost = container.querySelector('[data-testid="item-drag-ghost"]');
    expect(ghost).not.toBeNull();
    expect(ghost?.querySelector('img')).not.toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(1);

    pointer(canvasNode(), 'pointerup', cellX(2), cellX(1));
    expect(onMoveItem).toHaveBeenCalledWith({ x: 0, y: 0 }, { x: 2, y: 1 });
    expect(container.querySelector('[data-testid="item-drag-ghost"]')).toBeNull();
  });
});
