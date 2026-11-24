import { create } from 'zustand';
import {
  DEFAULT_ITEM_OFFSET,
  DEFAULT_ITEM_SCALE,
  GRID_SIZE_DEFAULT,
  MAP_JSON_VERSION,
  MAX_HISTORY_STEPS,
  resolveItemTransform,
  type DraftCell,
  type ItemTransformOverride,
  type DraftRegion,
  type EditorLayer,
  type EditorTool,
  type MapDraft,
  type MapStyle,
  type RegionStyle,
} from '@loredoku/shared';
import { computeLabelCell, coordKey, type Coord } from '@/lib/region';
import { findItemAnchor, isEmptyCell, itemFootprintKeys, matchesPlacement, resolveEraseTarget } from '@/lib/erase';
import { resolveMapStyle, stripRulerSymbols } from '@/lib/mapStyle';
import { regionStyleOverride } from '@/lib/regionStyle';

export type CellKey = `${number},${number}`;

export function cellKey(x: number, y: number): CellKey {
  return `${x},${y}`;
}

export function genRegionId(): string {
  return `rg_${Math.random().toString(16).slice(2, 10)}`;
}

export interface EditorMeta {
  currentVersionNo: number | null;
  status: 'draft' | 'published';
}

/** v0.7.0 (docs/v0.7.0.md §4): the editor hands over the region's **resolved** style; the store records only what differs from the map-level defaults, so a region that agrees everywhere carries no `style` key at all. */
export interface RegionInput {
  id: string;
  name: string;
  cells: Array<[number, number]>;
  style?: RegionStyle;
}

export type ConflictMode = 'override' | 'skip';

/** CLAR-603: the only selection types are `cell` and `region`. v0.5.0 SPEC-K12 moved the roster out of the map editor entirely, so a canvas selection is the only kind left. */
export type Selection =
  | { type: 'cell'; x: number; y: number }
  | { type: 'region'; regionId: string };

interface Snapshot {
  gridSize: number;
  cells: Map<CellKey, DraftCell>;
  regions: DraftRegion[];
  style: MapStyle;
}

export interface EditorState {
  mapId: number | null;
  gridSize: number;
  cells: Map<CellKey, DraftCell>;
  regions: DraftRegion[];
  style: MapStyle;
  activeTool: EditorTool;
  activeLayer: EditorLayer;
  selection: Selection | null;
  selectedRegionId: string | null;
  selectedAssetId: number | null;
  /** The palette selects an asset **and** one of its variants. */
  selectedVariantId: number | null;
  regionDraftSelection: Set<string>;
  zoom: number;
  pan: { x: number; y: number };
  dirty: boolean;
  currentVersionNo: number | null;
  status: 'draft' | 'published';
  past: Snapshot[];
  future: Snapshot[];

  init: (mapId: number, draft: MapDraft, meta: EditorMeta) => void;
  setTool: (tool: EditorTool) => void;
  setLayer: (layer: EditorLayer) => void;
  setSelection: (selection: Selection | null) => void;
  setSelectedRegion: (id: string | null) => void;
  /** Pass both, or neither — the selection is the (asset, variant) pair. */
  setSelectedItem: (assetId: number | null, variantId?: number | null) => void;

  toggleDraftCell: (x: number, y: number) => void;
  addDraftCells: (cells: Array<[number, number]>) => void;
  removeDraftCells: (cells: Array<[number, number]>) => void;
  clearDraftSelection: () => void;

  /** The background cell records which variant was painted. `variantId` is optional so a payload written before background assets could own several variants keeps loading — rendering falls back to the asset's first variant. */
  placeBackground: (assetId: number, variantId: number | undefined, x: number, y: number) => void;
  /** v0.10.9 (docs/v0.10.9.md §2): 「背景修饰」— one ornament per cell, always 1×1, and it never evicts the background or the item already sitting there. */
  placeDecoration: (assetId: number, variantId: number | undefined, x: number, y: number) => void;
  /** The caller hands over the chosen variant's id; the anchor freezes the footprint, so later variant edits never move placed items. v0.7.6: 新放置的 `w` / `h` 恒为 1（调用方显式传 1，让老草稿的多格锚点仍是合法值）。 */
  placeItem: (
    item: { assetId: number; variantId?: number; w: number; h: number },
    x: number,
    y: number,
  ) => void;
  /** v0.7.5 (docs/v0.7.5.md §5): 改已放置物品的**展示**变换（等比例缩放 + 按格偏移）。`x, y` 可以是脚位里的任意一格，内部会先解析到锚点；与默认值相同的字段不写进草稿，三个字段全默认时 `item` 上没有这三个键。 */
  setItemTransform: (x: number, y: number, patch: ItemTransformOverride) => void;
  /** v0.12.0: 拖动已放置的物品换位置。`from` 可以是脚位任意一格；返回 false 表示没物品或目标出界。一步撤销。 */
  moveItem: (fromX: number, fromY: number, toX: number, toY: number) => boolean;
  /**
   * v0.12.1：把这一格里正好是 `assetId` / `variantId` 的那一层拿掉（放置工具点第二下）。
   * 返回 false 表示那格放的不是这件 —— 调用方应该照常放置。
   */
  removePlacementAt: (
    x: number,
    y: number,
    layer: 'background' | 'decoration' | 'item',
    assetId: number,
    variantId: number | undefined,
  ) => boolean;
  eraseAt: (x: number, y: number) => void;
  clearCell: (x: number, y: number) => void;
  clearItemAt: (x: number, y: number) => void;

  createRegion: (input: RegionInput, mode: ConflictMode) => string;
  toggleRegionCell: (id: string, x: number, y: number) => void;
  updateRegion: (regionId: string, input: RegionInput) => void;
  /** 把一块区域的格子整体换成 `cells` —— 区域格子编辑会话的提交。 与逐格 `toggleRegionCell` 的差别就是「一步」：编辑十格撤销一次就回到原样。 顺带处理占用：`cells` 里若含别的区域已经占着的格子，从那些区域移走（与创建时的「覆盖」同义），被搬空的那块区域随之删除。 */
  setRegionCells: (id: string, cells: Coord[]) => void;
  deleteRegion: (id: string) => void;

  setGridSize: (size: number) => void;
  applyDraft: (draft: MapDraft) => void;
  /** Composes the whole 「地图基本信息」drawer. The updater receives the resolved style and returns the next one; the change lands in the undo stack as a single step. */
  setMapStyle: (updater: (style: MapStyle) => MapStyle) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  resetView: () => void;

  undo: () => void;
  redo: () => void;
  markSaved: () => void;
  setVersionInfo: (info: { currentVersionNo: number | null; status: 'draft' | 'published' }) => void;
  toDraft: () => MapDraft;
}

function snapshot(state: EditorState): Snapshot {
  return {
    gridSize: state.gridSize,
    cells: new Map(state.cells),
    regions: state.regions.map((region) => ({ ...region, cells: [...region.cells] })),
    style: state.style,
  };
}

export const useEditorStore = create<EditorState>((set, get) => {
  function commit(mutate: (next: Snapshot) => void): void {
    const state = get();
    const next = snapshot(state);
    mutate(next);
    const past = [...state.past, snapshot(state)].slice(-MAX_HISTORY_STEPS);
    set({ ...next, past, future: [], dirty: true });
  }

  return {
    mapId: null,
    gridSize: GRID_SIZE_DEFAULT,
    cells: new Map(),
    regions: [],
    style: resolveMapStyle(undefined),
    activeTool: 'select',
    activeLayer: 'background',
    selection: null,
    selectedRegionId: null,
    selectedAssetId: null,
    selectedVariantId: null,
    regionDraftSelection: new Set<string>(),
    zoom: 1,
    pan: { x: 0, y: 0 },
    dirty: false,
    currentVersionNo: null,
    status: 'draft',
    past: [],
    future: [],

    init: (mapId, draft, meta) => {
      const cells = new Map<CellKey, DraftCell>();
      for (const key of Object.keys(draft.cells)) {
        const cell = draft.cells[key];
        if (cell) cells.set(key as CellKey, cell);
      }
      set({
        mapId,
        gridSize: draft.gridSize,
        cells,
        regions: draft.regions,
        style: resolveMapStyle(draft.style),
        activeTool: 'select',
        activeLayer: 'background',
        selection: null,
        selectedRegionId: null,
        selectedAssetId: null,
        selectedVariantId: null,
        regionDraftSelection: new Set<string>(),
        zoom: 1,
        pan: { x: 0, y: 0 },
        dirty: false,
        currentVersionNo: meta.currentVersionNo,
        status: meta.status,
        past: [],
        future: [],
      });
    },

    setTool: (activeTool) =>
      activeTool === 'region'
        ? set({ activeTool })
        : set({ activeTool, regionDraftSelection: new Set<string>() }),
    setLayer: (activeLayer) => set({ activeLayer }),
    setSelection: (selection) => set({ selection }),
    setSelectedRegion: (selectedRegionId) => set({ selectedRegionId }),
    setSelectedItem: (selectedAssetId, variantId = null) =>
      set({ selectedAssetId, selectedVariantId: selectedAssetId === null ? null : variantId }),

    toggleDraftCell: (x, y) =>
      set((state) => {
        const key = coordKey(x, y);
        const next = new Set(state.regionDraftSelection);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return { regionDraftSelection: next };
      }),

    addDraftCells: (cells) =>
      set((state) => {
        const next = new Set(state.regionDraftSelection);
        for (const [x, y] of cells) next.add(coordKey(x, y));
        return { regionDraftSelection: next };
      }),

    removeDraftCells: (cells) =>
      set((state) => {
        const next = new Set(state.regionDraftSelection);
        for (const [x, y] of cells) next.delete(coordKey(x, y));
        return { regionDraftSelection: next };
      }),

    clearDraftSelection: () => set({ regionDraftSelection: new Set<string>() }),

    placeBackground: (assetId, variantId, x, y) =>
      commit((next) => {
        const key = cellKey(x, y);
        const cell: DraftCell = {
          ...next.cells.get(key),
          background: {
            assetId,
            ...(variantId === undefined ? {} : { variantId }),
          },
        };
        next.cells.set(key, cell);
      }),

    placeDecoration: (assetId, variantId, x, y) =>
      commit((next) => {
        const key = cellKey(x, y);
        const cell: DraftCell = {
          ...next.cells.get(key),
          decoration: {
            assetId,
            ...(variantId === undefined ? {} : { variantId }),
          },
        };
        next.cells.set(key, cell);
      }),

    placeItem: (item, x, y) =>
      commit((next) => {
        for (let dy = 0; dy < item.h; dy += 1) {
          for (let dx = 0; dx < item.w; dx += 1) {
            const key = cellKey(x + dx, y + dy);
            const cell: DraftCell = { ...next.cells.get(key) };
            delete cell.item;
            if (dx === 0 && dy === 0) {
              cell.item = {
                assetId: item.assetId,
                ...(item.variantId === undefined ? {} : { variantId: item.variantId }),
                w: item.w,
                h: item.h,
              };
            }
            next.cells.set(key, cell);
          }
        }
      }),

    // v0.12.0：搬家 = 从旧脚位摘掉、在新脚位整份写回；缩放/偏移跟走，撤销一步。
    moveItem: (fromX, fromY, toX, toY) => {
      const state = get();
      const anchor = findItemAnchor(state.cells, fromX, fromY);
      if (!anchor) return false;
      if (anchor.x === toX && anchor.y === toY) return false;
      const { w, h } = anchor.item;
      if (toX < 0 || toY < 0 || toX + w > state.gridSize || toY + h > state.gridSize) {
        return false;
      }
      commit((next) => {
        for (const key of itemFootprintKeys(anchor.item, anchor.x, anchor.y)) {
          const cell: DraftCell = { ...next.cells.get(key as CellKey) };
          delete cell.item;
          if (isEmptyCell(cell)) next.cells.delete(key as CellKey);
          else next.cells.set(key as CellKey, cell);
        }
        for (let dy = 0; dy < h; dy += 1) {
          for (let dx = 0; dx < w; dx += 1) {
            const key = cellKey(toX + dx, toY + dy);
            const cell: DraftCell = { ...next.cells.get(key) };
            delete cell.item;
            if (dx === 0 && dy === 0) cell.item = { ...anchor.item };
            next.cells.set(key, cell);
          }
        }
      });
      return true;
    },

    removePlacementAt: (x, y, layer, assetId, variantId) => {
      const state = get();
      if (!matchesPlacement(state.cells, x, y, layer, assetId, variantId)) return false;
      commit((next) => {
        if (layer === 'item') {
          const anchor = findItemAnchor(next.cells, x, y);
          if (!anchor) return;
          for (const rawKey of itemFootprintKeys(anchor.item, anchor.x, anchor.y)) {
            const key = rawKey as CellKey;
            const cell: DraftCell = { ...next.cells.get(key) };
            delete cell.item;
            if (isEmptyCell(cell)) next.cells.delete(key);
            else next.cells.set(key, cell);
          }
          return;
        }
        const key = cellKey(x, y);
        const cell: DraftCell = { ...next.cells.get(key) };
        delete cell[layer];
        if (isEmptyCell(cell)) next.cells.delete(key);
        else next.cells.set(key, cell);
      });
      return true;
    },

    setItemTransform: (x, y, patch) => {
      const state = get();
      const anchor = findItemAnchor(state.cells, x, y);
      if (!anchor) return;
      const current = resolveItemTransform(anchor.item);
      const resolved = resolveItemTransform({ ...current, ...patch });
      // NumberField 每次按键都提交；掐到边界的重复值不该在撤销栈里堆一串
      // 一模一样的步骤，所以「解析后没变化」直接返回。
      if (
        resolved.scale === current.scale &&
        resolved.offsetX === current.offsetX &&
        resolved.offsetY === current.offsetY
      ) {
        return;
      }
      commit((next) => {
        const cell = next.cells.get(anchor.key as CellKey);
        if (!cell?.item) return;
        next.cells.set(anchor.key as CellKey, {
          ...cell,
          item: {
            assetId: cell.item.assetId,
            ...(cell.item.variantId === undefined ? {} : { variantId: cell.item.variantId }),
            w: cell.item.w,
            h: cell.item.h,
            ...(resolved.scale === DEFAULT_ITEM_SCALE ? {} : { scale: resolved.scale }),
            ...(resolved.offsetX === DEFAULT_ITEM_OFFSET ? {} : { offsetX: resolved.offsetX }),
            ...(resolved.offsetY === DEFAULT_ITEM_OFFSET ? {} : { offsetY: resolved.offsetY }),
          },
        });
      });
    },

    // Eraser order: object layer → decoration layer → background layer
    // (top-most visual layer first; CLAR-603: no character layer).
    eraseAt: (x, y) => {
      const state = get();
      const target = resolveEraseTarget(state.cells, x, y);
      if (!target) return;
      const targetKey = target.key as CellKey;
      commit((next) => {
        if (target.layer === 'item') {
          const anchor = next.cells.get(targetKey)?.item;
          const keys = anchor
            ? itemFootprintKeys(anchor, target.x, target.y)
            : [target.key];
          for (const rawKey of keys) {
            const key = rawKey as CellKey;
            const cell = next.cells.get(key);
            if (!cell) continue;
            const copy = { ...cell };
            delete copy.item;
            if (isEmptyCell(copy)) next.cells.delete(key);
            else next.cells.set(key, copy);
          }
          return;
        }
        const cell = next.cells.get(targetKey);
        if (!cell) return;
        const copy = { ...cell };
        if (target.layer === 'decoration') delete copy.decoration;
        else delete copy.background;
        if (isEmptyCell(copy)) next.cells.delete(targetKey);
        else next.cells.set(targetKey, copy);
      });
    },

    clearCell: (x, y) =>
      commit((next) => {
        next.cells.delete(cellKey(x, y));
      }),

    clearItemAt: (x, y) =>
      commit((next) => {
        const key = cellKey(x, y);
        const cell = next.cells.get(key);
        if (!cell) return;
        const copy = { ...cell };
        delete copy.item;
        if (isEmptyCell(copy)) next.cells.delete(key);
        else next.cells.set(key, copy);
      }),

    createRegion: (input, mode) => {
      const id = input.id || genRegionId();
      commit((next) => {
        const keys = new Set(input.cells.map(([x, y]) => coordKey(x, y)));
        let regions = next.regions;
        if (mode === 'override') {
          regions = regions
            .map((region) => ({
              ...region,
              cells: region.cells.filter(([x, y]) => !keys.has(coordKey(x, y))),
            }))
            .filter((region) => region.cells.length > 0);
        }
        let cells = input.cells;
        if (mode === 'skip') {
          const owned = new Set<string>();
          for (const region of regions) {
            for (const [x, y] of region.cells) owned.add(coordKey(x, y));
          }
          cells = input.cells.filter(([x, y]) => !owned.has(coordKey(x, y)));
        }
        const styleOverride = input.style ? regionStyleOverride(input.style, next.style) : undefined;
        next.regions =
          cells.length === 0
            ? regions
            : [
                ...regions,
                {
                  id,
                  name: input.name,
                  cells: [...cells],
                  labelCell: computeLabelCell(cells),
                  ...(styleOverride ? { style: styleOverride } : {}),
                },
              ];
      });
      set({ selectedRegionId: id });
      return id;
    },

    toggleRegionCell: (id, x, y) =>
      commit((next) => {
        const key = coordKey(x, y);
        next.regions = next.regions.map((region) => {
          if (region.id !== id) return region;
          const exists = region.cells.some(([cx, cy]) => coordKey(cx, cy) === key);
          const cells: Array<[number, number]> = exists
            ? region.cells.filter(([cx, cy]) => coordKey(cx, cy) !== key)
            : [...region.cells, [x, y]];
          return { ...region, cells, labelCell: computeLabelCell(cells) };
        });
      }),

    updateRegion: (regionId, input) =>
      commit((next) => {
        const styleOverride = input.style ? regionStyleOverride(input.style, next.style) : undefined;
        next.regions = next.regions.map((region) =>
          region.id === regionId
            ? {
                id: input.id || region.id,
                name: input.name,
                cells: [...input.cells],
                labelCell: computeLabelCell(input.cells),
                ...(styleOverride ? { style: styleOverride } : {}),
              }
            : region,
        );
      }),

    setRegionCells: (id, cells) => {
      // 区域已经没了（撤销、换版本、别处删掉）就别记一步空撤销。
      if (!get().regions.some((region) => region.id === id)) return;
      commit((next) => {
        const keys = new Set(cells.map(([x, y]) => coordKey(x, y)));
        next.regions = next.regions
          .map((region) => {
            if (region.id === id) {
              return { ...region, cells: [...cells], labelCell: computeLabelCell(cells) };
            }
            // 占用了别的区域的格子 → 从那边移走（创建时的「覆盖」同义）。
            const kept = region.cells.filter(([x, y]) => !keys.has(coordKey(x, y)));
            if (kept.length === region.cells.length) return region;
            return { ...region, cells: kept, labelCell: computeLabelCell(kept) };
          })
          // 被搬空的区域没有意义，连同区域本身一起收掉。
          .filter((region) => region.cells.length > 0);
      });
    },

    deleteRegion: (id) => {
      commit((next) => {
        next.regions = next.regions.filter((region) => region.id !== id);
      });
      if (get().selectedRegionId === id) set({ selectedRegionId: null });
    },

    setGridSize: (size) =>
      commit((next) => {
        const inBounds = (x: number, y: number): boolean =>
          x >= 0 && y >= 0 && x < size && y < size;
        for (const key of next.cells.keys()) {
          const [x, y] = key.split(',').map(Number) as [number, number];
          if (!inBounds(x, y)) next.cells.delete(key);
        }
        next.regions = next.regions
          .map((region) => {
            const cells = region.cells.filter(([x, y]) => inBounds(x, y));
            return { ...region, cells, labelCell: computeLabelCell(cells) };
          })
          .filter((region) => region.cells.length > 0);
        next.gridSize = size;
      }),

    applyDraft: (draft) =>
      set((state) => {
        const cells = new Map<CellKey, DraftCell>();
        for (const key of Object.keys(draft.cells)) {
          const cell = draft.cells[key];
          if (cell) cells.set(key as CellKey, cell);
        }
        const past = [...state.past, snapshot(state)].slice(-MAX_HISTORY_STEPS);
        return {
          gridSize: draft.gridSize,
          cells,
          regions: draft.regions,
          style: resolveMapStyle(draft.style),
          past,
          future: [],
          dirty: true,
          selection: null,
          selectedRegionId: null,
          regionDraftSelection: new Set<string>(),
        };
      }),

    /**  */
    setMapStyle: (updater) =>
      commit((next) => {
        next.style = resolveMapStyle(updater(next.style));
      }),

    setZoom: (zoom) => set({ zoom }),
    setPan: (pan) => set({ pan }),
    resetView: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),
    undo: () => {
      const state = get();
      const previous = state.past.at(-1);
      if (!previous) return;
      const past = state.past.slice(0, -1);
      const future = [snapshot(state), ...state.future].slice(0, MAX_HISTORY_STEPS);
      set({ ...previous, past, future, dirty: true });
    },

    redo: () => {
      const state = get();
      const next = state.future[0];
      if (!next) return;
      const future = state.future.slice(1);
      const past = [...state.past, snapshot(state)].slice(-MAX_HISTORY_STEPS);
      set({ ...next, past, future, dirty: true });
    },

    markSaved: () => set({ dirty: false }),
    setVersionInfo: ({ currentVersionNo, status }) => set({ currentVersionNo, status }),

    toDraft: () => {
      const state = get();
      const cells: Record<string, DraftCell> = {};
      for (const [key, cell] of state.cells.entries()) {
        cells[key] = cell;
      }
      return {
        version: MAP_JSON_VERSION,
        gridSize: state.gridSize,
        cells,
        regions: state.regions,
        // 标尺的行列符号只由主题配置，地图草稿里不留副本 —— 留了就是
        // 「库里两处互相矛盾的值」，而渲染只认主题那一份。存量草稿里的旧值在读入
        // 时就被忽略，这一行保证它们也不会被再写回去。
        style: stripRulerSymbols(state.style),
      };
    },
  };
});
