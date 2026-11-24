import { beforeEach, describe, expect, it } from 'vitest';
import { readSelection, writeSelection, type SelectionKind } from './selectionCache';

/** 选中缓存：只认整数；换了主题、清了存储都该老实回 null。 */
describe('selectionCache', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('写进去再读回来', () => {
    for (const kind of ['assets', 'characters'] as SelectionKind[]) {
      writeSelection(kind, 'hlm', 42);
      expect(readSelection(kind, 'hlm')).toBe(42);
    }
  });

  it('按主题分开存，互不串味', () => {
    writeSelection('assets', 'hlm', 1);
    writeSelection('assets', 'default', 2);
    expect(readSelection('assets', 'hlm')).toBe(1);
    expect(readSelection('assets', 'default')).toBe(2);
    expect(readSelection('characters', 'hlm')).toBeNull();
  });

  it('存进去的不是整数就当作没选过', () => {
    localStorage.setItem('loredoku.selection.assets.hlm', 'abc');
    expect(readSelection('assets', 'hlm')).toBeNull();
    localStorage.setItem('loredoku.selection.assets.hlm', '1.5');
    expect(readSelection('assets', 'hlm')).toBeNull();
  });
});
