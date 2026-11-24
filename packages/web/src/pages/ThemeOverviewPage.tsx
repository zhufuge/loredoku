import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { ThemeCounts } from '@loredoku/shared';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/PageHeader';
import { useWorkspace } from '@/components/layout/WorkspaceContext';
import { CardHead } from '@/components/theme-overview/ThemeOverviewParts';
import { GameMarksCard } from '@/components/theme-overview/GameMarksCard';
import { ThemeInfoSection } from '@/components/theme-overview/ThemeInfoSection';
import { ThemeStyleSection } from '@/components/theme-overview/ThemeStyleSection';
import { DifficultyTiersSection } from '@/components/theme-overview/DifficultyTiersSection';
import { GameListTextsCard } from '@/components/theme-overview/GameListTextsCard';
import { DeleteThemeDialog } from '@/components/theme-overview/DeleteThemeDialog';
import {
  ThemeSaveSpine,
  ThemeSectionsProvider,
  useThemeSections,
} from '@/components/theme-overview/ThemeSections';
import { EditorUnsavedLeaveDialog } from '@/components/map-editor/EditorShell';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { SETTINGS_THEMES_PATH, type ModuleKey } from '@/lib/workspace';
import { MODULE_ICONS } from '@/lib/moduleIcons';

/** 入口只写「去哪、叫什么」，图标从 `MODULE_ICONS` 取 —— 与顶栏同一枚。 */
const COUNT_LINKS = [
  { module: 'assets', label: '资源', field: 'assets' },
  { module: 'maps', label: '地图', field: 'maps' },
  { module: 'characters', label: '角色', field: 'characters' },
  { module: 'puzzles', label: '谜题', field: 'puzzles' },
  { module: 'deployments', label: '部署', field: 'games' },
] as const satisfies ReadonlyArray<{
  module: ModuleKey;
  label: string;
  field: keyof ThemeCounts;
}>;

/** v0.12.1：本页的分区目录。分组字段直接在页上改，不再开弹窗； 左栏只回答「哪一块在哪」—— 这页有六块，靠滚动找人太慢。 */
const SECTIONS = [
  { id: 'overview', label: '概览' },
  { id: 'info', label: '基本信息' },
  { id: 'style', label: '地图初始样式' },
  { id: 'marks', label: '操作提示' },
  { id: 'tiers', label: '难度分级' },
  { id: 'texts', label: '游戏列表文案' },
] as const;

/** v0.8.0 §18：`/:code/overview` —— 一个工作空间自己的那页（导航第一项「概览」）。 这一页回答「这个空间是什么、按什么规矩长」：五格计数当入口（大数字 + 箭头）， 下面是这个空间自己的配置 —— 基本信息、地图初始样式、操作提示、难度分级、 列表文案。v0.12.1 起配置就在这一页改：分组字段用分区底部的保存， 单控件（上传、文案）失焦即存。 */
export function ThemeOverviewPage(): JSX.Element {
  const workspace = useWorkspace();
  const theme = workspace?.theme ?? null;
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview');
  const sections = useThemeSections();
  const dirtyCount = Object.values(sections.entries).filter((entry) => entry.dirty).length;
  const leaveGuard = useUnsavedChangesGuard(dirtyCount > 0);

  /** 目录跟上滚动：没有它，六段长页里点过的位置一滚就丢。只认贴着页头那一段。 */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const nodes = SECTIONS.map((entry) => document.getElementById(entry.id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    if (nodes.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: '-80px 0px -70% 0px' },
    );
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [theme?.code]);

  useEffect(() => {
    if (theme) document.title = `${theme.name} · 概览 · 格物`;
  }, [theme]);

  if (!workspace || !theme) {
    return (
      <section className="space-y-4">
        <p className="text-sm text-muted-foreground">没有选中主题。</p>
        <Button variant="outline" asChild>
          <Link to={SETTINGS_THEMES_PATH}>去主题配置</Link>
        </Button>
      </section>
    );
  }

  function discardAll(): void {
    for (const entry of Object.values(sections.entries)) {
      if (entry.dirty) entry.handle.discard();
    }
    setDiscardOpen(false);
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={theme.name}
        actions={
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            删除主题
          </Button>
        }
      />

      <ThemeSectionsProvider registry={sections}>
        <ThemeSaveSpine entries={sections.entries} onDiscardAll={() => setDiscardOpen(true)} />

        <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label="本页分区" className="hidden lg:block">
          <ul className="sticky top-20 space-y-0.5">
            {SECTIONS.map((entry) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  aria-current={activeSection === entry.id ? 'location' : undefined}
                  className={cn(
                    'block rounded-md px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    activeSection === entry.id
                      ? 'bg-accent/60 text-foreground'
                      : 'text-muted-foreground hover:bg-accent/40 hover:text-foreground',
                  )}
                >
                  {entry.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-4">
          {/*
           * 计数当入口：数字大、单位小、右上一个箭头 —— 一眼知道这里有什么、点了去哪。
           * 图标 24px、描边 1.5：24px 的 lucide 若还用默认 stroke-width=2，线条会粗一半，
           * 卡片排起来像几个加粗的按钮。
           */}
          <div
            id="overview"
            className="grid scroll-mt-24 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {COUNT_LINKS.map((entry) => {
              const Icon = MODULE_ICONS[entry.module];
              return (
                <Link
                  key={entry.module}
                  to={workspace.href(entry.module)}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent/40"
                >
                  {/* `self-start`：图标与**数字那一行**对齐，而不是与整块垂直居中。 */}
                  <Icon
                    className="h-6 w-6 shrink-0 self-start text-muted-foreground"
                    strokeWidth={1.5}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-kai text-2xl leading-none tabular-nums">
                      {theme.counts[entry.field]}
                    </span>
                    <span className="mt-1 block text-2xs text-muted-foreground">{entry.label}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </div>

          <ThemeInfoSection theme={theme} />
          <ThemeStyleSection theme={theme} />

          <div id="marks" className="scroll-mt-24">
            <GameMarksCard theme={theme} />
          </div>

          <DifficultyTiersSection theme={theme} />

          {/* 玩家侧列表页顶上那两行字：这个主题描述自己关卡时的口气。 */}
          <Card id="texts" className="scroll-mt-24 space-y-3 px-4 py-4">
            <CardHead title="游戏列表文案" note="改动即时保存" />
            <GameListTextsCard theme={theme} />
          </Card>
        </div>
        </div>
      </ThemeSectionsProvider>

      <DeleteThemeDialog theme={theme} open={deleteOpen} onOpenChange={setDeleteOpen} />

      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>放弃这 {dirtyCount} 处改动？</AlertDialogTitle>
            <AlertDialogDescription>草稿回到上次保存的状态，不会写回主题。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setDiscardOpen(false)}>
              继续编辑
            </Button>
            <Button variant="destructive" onClick={discardAll}>
              放弃
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EditorUnsavedLeaveDialog guard={leaveGuard} />
    </section>
  );
}
