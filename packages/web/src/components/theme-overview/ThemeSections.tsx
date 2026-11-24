import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';

/** v0.12.1：主题概览页的分区登记处。 六个分区各有自己的草稿与保存按钮；页面顶部只回答一句话「有几处没保存」， 保存全部 / 放弃全部顺着这张表挨个调用 —— 页面不需要知道每个分区内部长什么样。 */

/** 分区动作的稳定把手：函数每渲染都换，对象不换，登记表才不会因为一次输入就重排。 */
export interface ThemeSectionHandle {
  save: () => Promise<void> | void;
  discard: () => void;
}

export interface ThemeSectionEntry {
  label: string;
  dirty: boolean;
  /** 名称空着、档名空着这类「现在存也存不进去」的草稿。 */
  blocked: boolean;
  handle: ThemeSectionHandle;
}

interface ThemeSectionsApi {
  report: (id: string, entry: ThemeSectionEntry) => void;
  remove: (id: string) => void;
}

export interface ThemeSectionsRegistry extends ThemeSectionsApi {
  entries: Record<string, ThemeSectionEntry>;
}

const ThemeSectionsContext = createContext<ThemeSectionsApi | null>(null);

export function useThemeSections(): ThemeSectionsRegistry {
  const [entries, setEntries] = useState<Record<string, ThemeSectionEntry>>({});

  const report = useCallback((id: string, entry: ThemeSectionEntry) => {
    setEntries((previous) => {
      const old = previous[id];
      if (old && old.label === entry.label && old.dirty === entry.dirty && old.blocked === entry.blocked) {
        return previous;
      }
      return { ...previous, [id]: entry };
    });
  }, []);

  const remove = useCallback((id: string) => {
    setEntries((previous) => {
      if (!(id in previous)) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }, []);

  return { entries, report, remove };
}

/** 分区把「脏了没、存什么、丢什么」报上去。dirty / blocked 变了才重报； 动作写在稳定把手上，草稿每次改跟着换，但不会触发登记表更新。 */
export function useThemeSection(
  id: string,
  label: string,
  state: { dirty: boolean; blocked?: boolean },
  save: () => Promise<void> | void,
  discard: () => void,
): void {
  const api = useContext(ThemeSectionsContext);
  const handle = useRef<ThemeSectionHandle | null>(null);
  if (!handle.current) handle.current = { save: () => undefined, discard: () => undefined };
  handle.current.save = save;
  handle.current.discard = discard;

  const { dirty, blocked = false } = state;

  useEffect(() => {
    if (!api || !handle.current) return;
    api.report(id, { label, dirty, blocked, handle: handle.current });
  }, [api, id, label, dirty, blocked]);

  useEffect(() => {
    if (!api) return;
    return () => api.remove(id);
  }, [api, id]);
}

export function ThemeSectionsProvider({
  registry,
  children,
}: {
  registry: ThemeSectionsRegistry;
  children: ReactNode;
}): JSX.Element {
  const api = useMemo(
    () => ({ report: registry.report, remove: registry.remove }),
    [registry.report, registry.remove],
  );
  return <ThemeSectionsContext.Provider value={api}>{children}</ThemeSectionsContext.Provider>;
}

/** 页面顶上那条「未保存」脊线：只在有草稿时出现，不占固定高度。 */
export function ThemeSaveSpine({
  entries,
  onDiscardAll,
}: {
  entries: Record<string, ThemeSectionEntry>;
  onDiscardAll: () => void;
}): JSX.Element | null {
  const [saving, setSaving] = useState(false);
  const dirty = Object.values(entries).filter((entry) => entry.dirty);
  if (dirty.length === 0) return null;

  const blocked = dirty.some((entry) => entry.blocked);

  async function saveAll(): Promise<void> {
    setSaving(true);
    try {
      for (const entry of dirty) await entry.handle.save();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 px-4 py-2.5">
      <p className="text-xs">
        <span className="font-medium text-foreground">{dirty.length} 处未保存</span>
        <span className="text-muted-foreground">：{dirty.map((entry) => entry.label).join('、')}</span>
        {blocked ? <span className="ml-2 text-muted-foreground">先补全必填项</span> : null}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={saving}
          onClick={onDiscardAll}
        >
          放弃全部
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saving || blocked}
          title={blocked ? '有分区缺必填项，先补全再存' : undefined}
          onClick={() => void saveAll()}
        >
          {saving ? '保存中…' : '保存全部'}
        </Button>
      </div>
    </div>
  );
}
