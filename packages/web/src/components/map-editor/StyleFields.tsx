import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Hint } from '@/components/ui/hint';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export { Hint } from '@/components/ui/hint';

/** The number / colour controls the two info drawers share. They used to live inside `MapInfoDrawer`; the region branch of `EditorInfoDrawer` needed the exact same behaviour (write-through on every keystroke, blur only rolls back non-numeric text), so they moved here — one implementation, two hosts. */

/** A number field that writes through on **every** change. The text buffer is deliberately **not** re-synced while the field has focus, otherwise a clamped commit (e.g. typing `1` into a 32 ~ 240 field) would rewrite the text under the user's cursor and make multi-digit entry impossible. */
export function NumberField({
  id,
  value,
  min,
  max,
  step = 1,
  suffix,
  commit,
}: {
  id: string;
  value: number;
  /** 上下限可选 —— 区域标签的位置偏移不封顶，那两个框只保留步进。 其余所有数值字段照旧传死上下限。 */
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  commit: (value: number) => void;
}): JSX.Element {
  const [draft, setDraft] = useState(String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) return;
    setDraft((current) => (current === String(value) ? current : String(value)));
  }, [value]);

  const flush = (): void => {
    const text = draft.trim();
    // An emptied field (a `type="number"` input reports `''` for anything
    // non-numeric) is *not* a value — restore the committed one instead of
    // silently committing 0.
    if (text.length === 0) {
      setDraft(String(value));
      return;
    }
    const parsed = Number(text);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    commit(parsed);
  };

  return (
    <div className="flex items-center gap-1">
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          const parsed = Number(text);
          if (text.trim().length > 0 && Number.isFinite(parsed)) commit(parsed);
        }}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          flush();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            flush();
          }
        }}
        className="h-7 w-20 text-xs tabular-nums"
      />
      {suffix ? <span className="text-2xs text-muted-foreground">{suffix}</span> : null}
    </div>
  );
}

export function Row({
  label,
  hint,
  htmlFor,
  layout = 'inline',
  children,
}: {
  label: string;
  hint?: string;
  /** 标签点一下就把焦点送进控件；只有带 id 的控件才给。 */
  htmlFor?: string;
  /** `inline` = 抽屉里的「标签 ⋯ 控件」；`page` = 页内数值表的定宽标签列， 一列标签一列控件，控件不再右对齐到卡片边上。 */
  layout?: 'inline' | 'page';
  children: ReactNode;
}): JSX.Element {
  if (layout === 'page') {
    /** 页内数值表：标签一列、控件一列。字段说明挂在控件外框的 `title` 上， 不再每行挂一枚问号 —— 三十枚问号本身就是噪音，说明仍然随手可得。 */
    return (
      <div className="grid grid-cols-[minmax(5.5rem,9rem)_minmax(0,1fr)] items-center gap-x-3 gap-y-1">
        <Label
          htmlFor={htmlFor}
          className="flex items-center whitespace-nowrap text-xs font-normal text-muted-foreground"
        >
          <span>{label}</span>
        </Label>
        <div title={hint} className="min-w-0">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <Label
        htmlFor={htmlFor}
        className="flex items-center whitespace-nowrap text-2xs font-normal text-muted-foreground"
      >
        <span>{label}</span>
        {hint ? <Hint text={hint} /> : null}
      </Label>
      {children}
    </div>
  );
}
