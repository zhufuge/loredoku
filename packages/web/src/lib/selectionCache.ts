/**
 * v0.12.1：资源 / 角色页上次选中的条目，存在 localStorage 里 —— 切去别的页面再回来，
 * 列表滚回那一行、详情还是那一件。按主题分开存：换主题就是换一套内容。
 */
export type SelectionKind = 'assets' | 'characters';

const STORAGE_PREFIX = 'loredoku.selection';

function storageKey(kind: SelectionKind, themeCode: string): string {
  return `${STORAGE_PREFIX}.${kind}.${themeCode}`;
}

export function readSelection(kind: SelectionKind, themeCode: string): number | null {
  try {
    const raw = window.localStorage.getItem(storageKey(kind, themeCode));
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

export function writeSelection(kind: SelectionKind, themeCode: string, id: number): void {
  try {
    window.localStorage.setItem(storageKey(kind, themeCode), String(id));
  } catch {
    // 隐私模式 / 配额满：缓存是锦上添花，失败不影响当前选择。
  }
}
