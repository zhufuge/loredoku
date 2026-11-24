import { beforeEach, describe, expect, it } from 'vitest';
import type { MapDraft, RegionStyle } from '@loredoku/shared';
import { DEFAULT_MAP_STYLE, MAP_JSON_VERSION } from '@loredoku/shared';
import { useEditorStore, type RegionInput } from './editorStore';

const store = () => useEditorStore.getState();

/** v0.5.0 SPEC-K12 §9.2: the participant half moved to `puzzleStore.test.ts` with its code; what is left here is the canvas / style / undo stack. */
function draft(gridSize = 6): MapDraft {
  return {
    version: 3,
    gridSize,
    cells: {},
    regions: [],
  };
}

const regionInput = (id: string, cells: Array<[number, number]>, style?: RegionInput['style']): RegionInput => ({
  id,
  name: 'Room',
  cells,
  ...(style ? { style } : {}),
});

beforeEach(() => {
  store().init(1, draft(), { currentVersionNo: null, status: 'draft' });
});

describe('placement', () => {
  it('places a background with or without a variant and marks the map dirty', () => {
    store().placeBackground(7, 41, 2, 3);
    expect(store().cells.get('2,3')).toEqual({ background: { assetId: 7, variantId: 41 } });
    expect(store().dirty).toBe(true);
    expect(store().past).toHaveLength(1);

    // 调用方没有 variant 可给时，格子里只记 assetId。
    store().placeBackground(7, undefined, 4, 4);
    expect(store().cells.get('4,4')).toEqual({ background: { assetId: 7 } });
  });

  // 背景修饰与背景 / 物品各占一格、互不顶替。
  it('v0.10.9: places a background decoration without touching the other two', () => {
    store().placeBackground(7, 41, 2, 3);
    store().placeItem({ assetId: 5, variantId: 1, w: 1, h: 1 }, 2, 3);
    store().placeDecoration(9, 42, 2, 3);
    expect(store().cells.get('2,3')).toEqual({
      background: { assetId: 7, variantId: 41 },
      item: { assetId: 5, variantId: 1, w: 1, h: 1 },
      decoration: { assetId: 9, variantId: 42 },
    });
  });

  it('v0.10.9: a second decoration on the same cell replaces the first', () => {
    store().placeDecoration(9, 42, 2, 3);
    store().placeDecoration(10, 43, 2, 3);
    expect(store().cells.get('2,3')?.decoration).toEqual({ assetId: 10, variantId: 43 });
  });

  it('places a multi-cell object with a single anchor and erases its whole footprint', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 2, h: 2 }, 0, 0);
    expect(store().cells.get('0,0')?.item).toEqual({ assetId: 5, variantId: 1, w: 2, h: 2 });
    expect(store().cells.get('1,0')?.item).toBeUndefined();
    expect(store().cells.has('1,1')).toBe(true);

    // 从任意占位格擦除都会带走整套脚位。
    store().eraseAt(1, 1);
    expect(store().cells.size).toBe(0);
  });
});

describe('eraseAt', () => {
  // docs/v0.2.5.md BUG-406 — object layer first, background last.
  it('erases the object layer before the background layer', () => {
    store().placeBackground(1, 11, 0, 0);
    store().placeItem({ assetId: 2, variantId: 1, w: 1, h: 1 }, 0, 0);

    store().eraseAt(0, 0);
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 1, variantId: 11 } });

    store().eraseAt(0, 0);
    expect(store().cells.has('0,0')).toBe(false);
  });

  it('ignores activeLayer', () => {
    store().placeBackground(1, 11, 0, 0);
    store().placeItem({ assetId: 2, variantId: 1, w: 1, h: 1 }, 0, 0);

    store().setLayer('background');
    store().eraseAt(0, 0);
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 1, variantId: 11 } });

    store().setLayer('item');
    store().eraseAt(0, 0);
    expect(store().cells.has('0,0')).toBe(false);
  });

  // 三样东西同格时，橡皮按 物品 → 背景修饰 → 背景 一路擦下去。
  it('v0.10.9: erases item, then decoration, then background', () => {
    store().placeBackground(1, 11, 0, 0);
    store().placeDecoration(3, 31, 0, 0);
    store().placeItem({ assetId: 2, variantId: 1, w: 1, h: 1 }, 0, 0);

    store().eraseAt(0, 0);
    expect(store().cells.get('0,0')).toEqual({
      background: { assetId: 1, variantId: 11 },
      decoration: { assetId: 3, variantId: 31 },
    });

    store().eraseAt(0, 0);
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 1, variantId: 11 } });

    store().eraseAt(0, 0);
    expect(store().cells.has('0,0')).toBe(false);
  });

  it('does not push history for a no-op erase', () => {
    const before = store().past.length;
    store().eraseAt(0, 0);
    expect(store().past).toHaveLength(before);
    expect(store().dirty).toBe(false);
  });

  it('records two erases as two steps undone in reverse order', () => {
    store().placeBackground(1, 11, 0, 0);
    store().placeItem({ assetId: 2, variantId: 1, w: 1, h: 1 }, 0, 0);
    const baseline = store().past.length;

    store().eraseAt(0, 0);
    store().eraseAt(0, 0);
    expect(store().past).toHaveLength(baseline + 2);
    expect(store().cells.has('0,0')).toBe(false);

    store().undo();
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 1, variantId: 11 } });
    store().undo();
    expect(store().cells.get('0,0')).toEqual({
      background: { assetId: 1, variantId: 11 },
      item: { assetId: 2, variantId: 1, w: 1, h: 1 },
    });
  });
});

describe('history', () => {
  it('undoes and redoes a placement, and a new action clears the redo stack', () => {
    store().placeBackground(1, 11, 0, 0);
    store().undo();
    expect(store().cells.size).toBe(0);
    store().redo();
    expect(store().cells.get('0,0')?.background).toEqual({ assetId: 1, variantId: 11 });

    store().undo();
    expect(store().future).toHaveLength(1);
    store().placeBackground(2, 12, 1, 1);
    expect(store().future).toHaveLength(0);
  });

  it('markSaved resets the dirty flag', () => {
    store().placeBackground(1, 11, 0, 0);
    expect(store().dirty).toBe(true);
    // markSaved 不收修订号。
    store().markSaved();
    expect(store().dirty).toBe(false);
  });
});

describe('regions', () => {
  it('creates a region with the provided id and selects it, overriding conflicting cells', () => {
    const id = store().createRegion(regionInput('rg_a', [[0, 0], [1, 0]]), 'override');
    expect(id).toBe('rg_a');
    expect(store().selectedRegionId).toBe(id);
    expect(store().regions[0]?.cells).toEqual([[0, 0], [1, 0]]);
    expect(store().regions[0]?.labelCell).toEqual([1, 0]);

    store().createRegion(regionInput('rg_b', [[1, 0], [2, 0]]), 'override');
    expect(store().regions.find((region) => region.id === id)?.cells).toEqual([[0, 0]]);
  });

  it('skips conflicting cells when requested', () => {
    store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
    const second = store().createRegion(regionInput('rg_b', [[0, 0], [2, 2]]), 'skip');
    expect(store().regions.find((region) => region.id === second)?.cells).toEqual([[2, 2]]);
  });

  it('toggles a cell in and out of a region', () => {
    const id = store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
    store().toggleRegionCell(id, 1, 0);
    expect(store().regions[0]?.cells).toHaveLength(2);
    store().toggleRegionCell(id, 0, 0);
    expect(store().regions[0]?.cells).toEqual([[1, 0]]);
  });

  it('updates and deletes a region', () => {
    const id = store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
    store().updateRegion(id, { ...regionInput('rg_a', [[0, 0], [0, 1]]), name: 'Hall' });
    expect(store().regions[0]?.cells).toHaveLength(2);
    expect(store().regions[0]?.name).toBe('Hall');
    expect(store().regions[0]?.labelCell).toEqual([0, 1]);
    store().deleteRegion(id);
    expect(store().regions).toHaveLength(0);
    expect(store().selectedRegionId).toBeNull();
  });

  describe('setRegionCells（v0.11.5 区域格子编辑的提交）', () => {
    it('换成新格子并重算标签格，整段编辑只占一步撤销', () => {
      const id = store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
      const before = store().past.length;
      store().setRegionCells(id, [[0, 0], [0, 1], [0, 2]]);
      expect(store().regions[0]?.cells).toEqual([[0, 0], [0, 1], [0, 2]]);
      // labelCell 落在最底行（`computeLabelCell`）。
      expect(store().regions[0]?.labelCell).toEqual([0, 2]);
      expect(store().past.length).toBe(before + 1);
      store().undo();
      expect(store().regions[0]?.cells).toEqual([[0, 0]]);
    });

    it('把别人的格子挪过来，被搬空的那块随之删掉', () => {
      const a = store().createRegion(regionInput('rg_a', [[0, 0], [1, 0]]), 'override');
      store().createRegion(regionInput('rg_b', [[1, 0]]), 'override');
      // 甲区把乙区唯一那格吃进来。
      store().setRegionCells(a, [[0, 0], [1, 0]]);
      expect(store().regions.find((region) => region.id === 'rg_b')).toBeUndefined();
      expect(store().regions.find((region) => region.id === a)?.cells).toEqual([[0, 0], [1, 0]]);
    });

    it('只从别人身上摘掉被占的那几格，不整块搬空', () => {
      const a = store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
      store().createRegion(regionInput('rg_b', [[1, 0], [2, 0]]), 'override');
      store().setRegionCells(a, [[0, 0], [1, 0]]);
      expect(store().regions.find((region) => region.id === 'rg_b')?.cells).toEqual([[2, 0]]);
    });

    it('区域不存在时什么都不做（不记空撤销）', () => {
      store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
      const before = store().regions;
      const steps = store().past.length;
      store().setRegionCells('nope', [[5, 5]]);
      expect(store().regions).toBe(before);
      expect(store().past.length).toBe(steps);
    });
  });
});

describe('region draft selection', () => {
  it('toggles, adds, removes and clears draft cells', () => {
    store().toggleDraftCell(0, 0);
    expect(Array.from(store().regionDraftSelection)).toEqual(['0,0']);
    store().toggleDraftCell(0, 0);
    expect(store().regionDraftSelection.size).toBe(0);

    store().addDraftCells([[1, 0], [1, 1]]);
    expect(store().regionDraftSelection.size).toBe(2);
    store().removeDraftCells([[1, 0]]);
    expect(Array.from(store().regionDraftSelection)).toEqual(['1,1']);
    store().clearDraftSelection();
    expect(store().regionDraftSelection.size).toBe(0);
  });

  it('clears the draft when switching away from the region tool', () => {
    store().setTool('region');
    store().addDraftCells([[0, 0]]);
    store().setTool('region');
    expect(store().regionDraftSelection.size).toBe(1);
    store().setTool('select');
    expect(store().regionDraftSelection.size).toBe(0);
  });
});

describe('selection', () => {
  it('stores typed cell and region selections (CLAR-603: no character selection)', () => {
    store().setSelection({ type: 'cell', x: 1, y: 2 });
    expect(store().selection).toEqual({ type: 'cell', x: 1, y: 2 });
    store().setSelection({ type: 'region', regionId: 'rg_a' });
    expect(store().selection).toEqual({ type: 'region', regionId: 'rg_a' });
    store().setSelection(null);
    expect(store().selection).toBeNull();
  });
});

describe('cell clearing', () => {
  it('clears a cell object and then the whole cell', () => {
    store().placeBackground(1, 11, 0, 0);
    store().placeItem({ assetId: 2, variantId: 1, w: 1, h: 1 }, 0, 0);
    store().clearItemAt(0, 0);
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 1, variantId: 11 } });
    store().clearCell(0, 0);
    expect(store().cells.has('0,0')).toBe(false);
  });
});

describe('grid resize', () => {
  it('crops out-of-bounds cells and regions', () => {
    store().placeBackground(1, 11, 5, 5);
    store().createRegion(regionInput('rg_a', [[5, 5]]), 'override');
    store().setGridSize(3);
    expect(store().gridSize).toBe(3);
    expect(store().cells.has('5,5')).toBe(false);
    expect(store().regions).toHaveLength(0);
  });
});

describe('init', () => {
  it('hydrates a draft without marking it dirty', () => {
    const loaded = draft(4);
    loaded.cells['0,0'] = { item: { assetId: 3, w: 1, h: 1 } };
    loaded.regions = [
      {
        id: 'rg_x',
        name: 'Loaded',
        cells: [[0, 0]],
        style: { outline: { width: 6 } },
      },
    ];
    store().init(9, loaded, { currentVersionNo: 2, status: 'published' });

    expect(store().mapId).toBe(9);
    expect(store().gridSize).toBe(4);
    expect(store().cells.get('0,0')?.item?.assetId).toBe(3);
    expect(store().regions).toHaveLength(1);
    expect(store().currentVersionNo).toBe(2);
    expect(store().status).toBe('published');
    expect(store().past).toHaveLength(0);
    expect(store().dirty).toBe(false);
  });
});

describe('toDraft (FEAT-K14: MapDraft v3)', () => {
  it('serialises cells and the resolved style — no roster (SPEC-K12), no palette (Q16)', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 1, h: 1 }, 1, 1);
    const output = store().toDraft();
    // the map JSON is v7 — regions carry only their style differences;
    // participants live in the puzzle.
    expect(output.version).toBe(MAP_JSON_VERSION);
    expect(output.cells['1,1']?.item).toEqual({ assetId: 5, variantId: 1, w: 1, h: 1 });
    expect('characterSlots' in output).toBe(false);
    expect('placedCharacters' in output).toBe(false);

    // The grid separator defaults to 4px.
    expect(output.style?.gridSeparator).toEqual({ width: 4, color: '#000000' });
    // The linkage palette moved to PuzzleDraft; MapStyle no longer carries it.
    expect(output.style && 'linkageColors' in output.style).toBe(false);
  });

  /** 标尺的行列符号只由主题配置，地图草稿里不留副本。 留着的话库里会出现两处互相矛盾的值（主题写「列」、这张图还是 `C`），而渲染只认主题那一份 —— 那张图看起来就像「改不动」。 */
  it('v0.10.8: drops the ruler symbols — they belong to the theme, not the map', () => {
    const output = store().toDraft();
    expect(output.style?.ruler).toEqual({ fontSize: 24, gap: 24 });
    expect(output.style && 'columnSymbol' in output.style.ruler).toBe(false);
  });
});

describe('map style (v0.3.8 FEAT-D02/D03)', () => {
  it('starts from the shipped defaults, always fully resolved, and adopts the loaded style block', () => {
    const style = store().style;
    expect(style.cellSize).toBeNull();
    // 12px frame, 32px region label.
    expect(style.canvasFrame.width).toBe(12);
    expect(style.regionLabel.fontSize).toBe(32);

    store().init(
      2,
      {
        ...draft(),
        style: {
          cellSize: 150,
          gridSeparator: { width: 4, color: '#112233' },
        },
      } as MapDraft,
      { currentVersionNo: null, status: 'draft' },
    );
    expect(store().style.cellSize).toBe(150);
    expect(store().style.gridSeparator).toEqual({ width: 4, color: '#112233' });
    // Untouched fields keep their defaults.
    expect(store().style.canvasFrame).toEqual({ width: 12, color: '#000000' });
  });

  it('setMapStyle commits one undoable step and clamps the result', () => {
    store().setMapStyle((current) => ({
      ...current,
      canvasFrame: { ...current.canvasFrame, width: 99 },
    }));
    expect(store().style.canvasFrame.width).toBe(12);
    expect(store().dirty).toBe(true);
    expect(store().past).toHaveLength(1);
    store().undo();
    // The default is 12px.
    expect(store().style.canvasFrame.width).toBe(12);
  });

  it('v0.7.0: the map-level outline width only moves the default, never the regions', () => {
    store().createRegion(regionInput('rg_a', [[0, 0]]), 'override');
    store().createRegion(
      regionInput('rg_b', [[2, 2]], {
        outline: { width: 6, color: '#111111' },
        highlight: { width: 5, color: '#3B82F6' },
        label: {
          fontFamily: 'system',
          fontSize: 32,
          strokeWidth: 10,
          color: '#FFFFFF',
          strokeColor: '#000000',
          hoverFontSize: 36,
          hoverColor: '#FFFFFF',
          hoverStrokeColor: '#3B82F6',
          hoverStrokeWidth: 10,
        },
        labelOffset: { x: 0, y: 0 },
      }),
      'override',
    );
    // Only the outline width / colour and the highlight width differ from the
    // shipped defaults (outline 12 / #000000, highlight 12 / #3B82F6).
    expect(store().regions[1]?.style).toEqual({
      outline: { width: 6, color: '#111111' },
      highlight: { width: 5 },
    });

    store().setMapStyle((current) => ({
      ...current,
      regionOutline: { ...current.regionOutline, width: 10 },
    }));
    expect(store().style.regionOutline.width).toBe(10);
    // The plain region follows the new default and carries no override …
    expect(store().regions[0]?.style).toBeUndefined();
    // … while the recorded override survives; only the *default* moved.
    expect(store().regions[1]?.style?.outline?.width).toBe(6);
    // One undo step for the style itself.
    expect(store().past).toHaveLength(3);
    store().undo();
    expect(store().style.regionOutline.width).toBe(12);
  });

  it('v0.7.0: creating a region whose style equals the defaults stores no style key', () => {
    store().createRegion(
      regionInput('rg_a', [[0, 0]], {
        outline: { width: 12, color: '#000000' },
        highlight: { width: 12, color: '#3B82F6' },
        label: {
          fontFamily: 'system',
          fontSize: 32,
          strokeWidth: 10,
          color: '#FFFFFF',
          strokeColor: '#000000',
          hoverFontSize: 36,
          hoverColor: '#FFFFFF',
          hoverStrokeColor: '#3B82F6',
          hoverStrokeWidth: 10,
        },
        labelOffset: { x: 0, y: 0 },
      }),
      'override',
    );
    expect('style' in (store().regions[0] ?? {})).toBe(false);
  });

  it('v0.7.0: updating a region drops a style that came to match the defaults', () => {
    store().createRegion(
      regionInput('rg_a', [[0, 0]], {
        outline: { width: 6, color: '#111111' },
        highlight: { width: 12, color: '#3B82F6' },
        label: {
          fontFamily: 'system',
          fontSize: 32,
          strokeWidth: 10,
          color: '#FFFFFF',
          strokeColor: '#000000',
          hoverFontSize: 36,
          hoverColor: '#FFFFFF',
          hoverStrokeColor: '#3B82F6',
          hoverStrokeWidth: 10,
        },
        labelOffset: { x: 0, y: 0 },
      }),
      'override',
    );
    expect(store().regions[0]?.style).toEqual({ outline: { width: 6, color: '#111111' } });
    store().updateRegion('rg_a', {
      id: 'rg_a',
      name: 'Room',
      cells: [[0, 0]],
      style: {
        outline: { width: 12, color: '#000000' },
        highlight: { width: 12, color: '#3B82F6' },
        label: {
          fontFamily: 'system',
          fontSize: 32,
          strokeWidth: 10,
          color: '#FFFFFF',
          strokeColor: '#000000',
          hoverFontSize: 36,
          hoverColor: '#FFFFFF',
          hoverStrokeColor: '#3B82F6',
          hoverStrokeWidth: 10,
        },
        labelOffset: { x: 0, y: 0 },
      },
    });
    expect('style' in (store().regions[0] ?? {})).toBe(false);
  });

  it('applyDraft adopts the imported style and resets the history', () => {
    store().setMapStyle((current) => ({ ...current, border: { ...current.gridSeparator, width: 8 } }));
    store().applyDraft({ ...draft(), style: { cellSize: 200 } } as MapDraft);
    expect(store().style.cellSize).toBe(200);
    expect(store().style.gridSeparator.width).toBe(4);
    expect(store().dirty).toBe(true);
  });
});

/** v0.7.5 (docs/v0.7.5.md §5): 展示变换存在**脚位锚点**上，缺省不写键。 信息框可能停在脚位里的任意一格（2×2 的中间那格也是合法选中），所以动作自己解析锚点，调用方只管传当前格。 */
describe('setItemTransform', () => {
  it('records only the fields that differ from the default', () => {
    store().placeItem({ assetId: 5, w: 1, h: 1 }, 1, 1);
    store().setItemTransform(1, 1, { scale: 1.5, offsetX: -0.5 });
    expect(store().cells.get('1,1')?.item).toEqual({
      assetId: 5,
      w: 1,
      h: 1,
      scale: 1.5,
      offsetX: -0.5,
    });
  });

  it('resolves the anchor from any cell of the footprint', () => {
    store().placeItem({ assetId: 5, w: 2, h: 2 }, 0, 0);
    store().setItemTransform(1, 1, { scale: 2 });
    expect(store().cells.get('0,0')?.item?.scale).toBe(2);
    // 其余脚位格仍然只是占位，不携带 item。
    expect(store().cells.get('1,1')?.item).toBeUndefined();
  });

  it('clamps and rounds to two decimals', () => {
    store().placeItem({ assetId: 5, w: 1, h: 1 }, 0, 0);
    store().setItemTransform(0, 0, { scale: 99, offsetX: -99, offsetY: 0.333 });
    expect(store().cells.get('0,0')?.item).toEqual({
      assetId: 5,
      w: 1,
      h: 1,
      scale: 4,
      offsetX: -4,
      offsetY: 0.33,
    });
  });

  it('drops the keys again when everything is back at the default, without a no-op history step', () => {
    store().placeItem({ assetId: 5, variantId: 7, w: 2, h: 1 }, 0, 0);
    store().setItemTransform(0, 0, { scale: 2, offsetY: 1 });
    const before = store().past.length;
    store().setItemTransform(0, 0, { scale: 1, offsetX: 0, offsetY: 0 });
    expect(store().cells.get('0,0')?.item).toEqual({ assetId: 5, variantId: 7, w: 2, h: 1 });
    expect(store().past.length).toBe(before + 1);

    // 已经是 1（默认），再提交一次 1 不该进撤销栈；夹到边界的值才算一步。
    store().setItemTransform(0, 0, { scale: 1 });
    expect(store().past.length).toBe(before + 1);
    store().setItemTransform(0, 0, { offsetX: 99 });
    expect(store().past.length).toBe(before + 2);
  });

  it('ignores a cell with no item', () => {
    store().setItemTransform(4, 4, { scale: 2 });
    expect(store().cells.size).toBe(0);
    expect(store().dirty).toBe(false);
  });
});

/** 区域标签位置偏移 —— 每块区域独立配置，缺省不落盘。 这一层钉的是**存储契约**：偏移非 0 时跟着区域一起存下来，两轴都 0 时不写 `style` 键（与其它字段同一条「只记差异」的规矩）。 */
describe('区域标签位置偏移（v0.9.6）', () => {
  const baseRegionStyle = (): RegionStyle => ({
    outline: { width: DEFAULT_MAP_STYLE.regionOutline.width, color: DEFAULT_MAP_STYLE.regionOutline.color },
    highlight: {
      width: DEFAULT_MAP_STYLE.regionHighlight.width,
      color: DEFAULT_MAP_STYLE.regionHighlight.color,
    },
    label: DEFAULT_MAP_STYLE.regionLabel,
    labelOffset: { x: 0, y: 0 },
  });

  it('存下非 0 的偏移，逐区域独立', () => {
    store().createRegion(
      regionInput('rg_a', [[0, 0]], { ...baseRegionStyle(), labelOffset: { x: 12, y: -6 } }),
      'override',
    );
    store().createRegion(regionInput('rg_b', [[2, 2]]), 'override');

    expect(store().regions[0]?.style?.label?.offset).toEqual({ x: 12, y: -6 });
    expect(store().regions[1]?.style).toBeUndefined();
  });

  it('两轴都是 0 时整个 style 键不落盘', () => {
    store().createRegion(regionInput('rg_a', [[0, 0]], baseRegionStyle()), 'override');
    expect('style' in (store().regions[0] ?? {})).toBe(false);
  });
});

describe('moveItem（v0.12.0 拖动已放置物品）', () => {
  it('把整件物品连同脚位搬到新锚点，缩放/偏移跟着走，撤销一步', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 2, h: 2 }, 0, 0);
    store().setItemTransform(0, 0, { scale: 1.5 });
    const before = store().past.length;

    expect(store().moveItem(0, 0, 3, 3)).toBe(true);
    expect(store().cells.get('0,0')).toBeUndefined();
    expect(store().cells.get('3,3')?.item).toEqual({
      assetId: 5,
      variantId: 1,
      w: 2,
      h: 2,
      scale: 1.5,
    });
    expect(store().cells.get('4,4')).toBeDefined();
    expect(store().past).toHaveLength(before + 1);

    store().undo();
    expect(store().cells.get('0,0')?.item?.assetId).toBe(5);
  });

  it('越界或没有物品时不动，也不留撤销步', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 2, h: 2 }, 0, 0);
    const past = store().past.length;
    expect(store().moveItem(0, 0, 5, 5)).toBe(false);
    expect(store().moveItem(9, 9, 1, 1)).toBe(false);
    expect(store().past).toHaveLength(past);
  });

  it('旧脚位上的背景 / 修饰不被带走', () => {
    store().placeBackground(7, 41, 0, 0);
    store().placeItem({ assetId: 5, variantId: 1, w: 1, h: 1 }, 0, 0);
    expect(store().moveItem(0, 0, 2, 2)).toBe(true);
    expect(store().cells.get('0,0')?.background).toEqual({ assetId: 7, variantId: 41 });
    expect(store().cells.get('2,2')?.item?.assetId).toBe(5);
  });
});

describe('removePlacementAt（v0.12.1 放置工具点第二下拿掉）', () => {
  it('同格同一件：拿掉那层，别层不跟着陪葬', () => {
    store().placeBackground(7, 41, 0, 0);
    store().placeDecoration(9, 42, 0, 0);
    store().placeItem({ assetId: 5, variantId: 1, w: 1, h: 1 }, 0, 0);

    expect(store().removePlacementAt(0, 0, 'item', 5, 1)).toBe(true);
    expect(store().cells.get('0,0')).toEqual({
      background: { assetId: 7, variantId: 41 },
      decoration: { assetId: 9, variantId: 42 },
    });

    expect(store().removePlacementAt(0, 0, 'decoration', 9, 42)).toBe(true);
    expect(store().cells.get('0,0')).toEqual({ background: { assetId: 7, variantId: 41 } });

    expect(store().removePlacementAt(0, 0, 'background', 7, 41)).toBe(true);
    expect(store().cells.has('0,0')).toBe(false);
  });

  it('多格物品：点脚位任意一格都拿掉整套，空占位一并清掉', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 2, h: 2 }, 0, 0);

    expect(store().removePlacementAt(1, 1, 'item', 5, 1)).toBe(true);
    expect(store().cells.size).toBe(0);
  });

  it('形态或资源对不上时不动，也不留撤销步', () => {
    store().placeItem({ assetId: 5, variantId: 1, w: 1, h: 1 }, 0, 0);
    store().placeBackground(7, 41, 0, 0);
    const past = store().past.length;

    expect(store().removePlacementAt(0, 0, 'item', 5, 2)).toBe(false);
    expect(store().removePlacementAt(0, 0, 'item', 6, 1)).toBe(false);
    expect(store().removePlacementAt(0, 0, 'background', 7, 99)).toBe(false);
    expect(store().removePlacementAt(3, 3, 'background', 7, 41)).toBe(false);
    expect(store().past).toHaveLength(past);
  });
});


