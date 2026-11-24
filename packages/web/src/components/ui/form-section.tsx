import type { ReactNode } from 'react';
import { Hint } from '@/components/ui/hint';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * v0.12.1: 工坊里所有编辑表单共用的两种密度。
 *
 * `page` —— 左目录右表纸页面上那张「表纸」：标题压在一条 1px 界线上，
 * 字段按两列栅格排，长字段跨两列；保存动作收在分节末尾的右端。
 * `panel` —— 320px 编辑器抽屉：标题后带问号、分区之间一条下边框、
 * 字段一行挨一行（原来 `MapInfoDrawer` / `PuzzleInfoDrawer` 各抄了一份）。
 */
export function FormSection({
  title,
  hint,
  description,
  action,
  density = 'page',
  children,
}: {
  title: string;
  hint?: string;
  description?: string;
  action?: ReactNode;
  density?: 'page' | 'panel';
  children: ReactNode;
}): JSX.Element {
  if (density === 'panel') {
    return (
      <section className="space-y-2 border-b px-4 py-3 last:border-b-0">
        <h3 className="flex items-center text-xs font-semibold text-foreground">
          <span>{title}</span>
          {hint ? <Hint text={hint} /> : null}
        </h3>
        <div className="space-y-2">{children}</div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <header className="flex items-start justify-between gap-3 border-b pb-2">
        <div>
          <h3 className="flex items-center text-base font-semibold leading-tight">
            <span>{title}</span>
            {hint ? <Hint text={hint} /> : null}
          </h3>
          {description ? (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/** 320px 编辑器抽屉里的分区 —— 原 `MapInfoDrawer` / `PuzzleInfoDrawer` 各抄了一份同款。 */
export function PanelSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <FormSection density="panel" title={title} hint={hint}>
      {children}
    </FormSection>
  );
}

/** 表单末尾的动作条：只有右对齐的按钮，不再加第二条界线 —— 分节标题已经画过一条。 */
export function FormActions({ children }: { children: ReactNode }): JSX.Element {
  return <div className="flex justify-end gap-2">{children}</div>;
}

/** 表纸上的字段栅格：宽屏两列、窄屏一列；列间距 24、行间距 16。 */
export function FormGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return <div className={cn('grid gap-x-6 gap-y-4 md:grid-cols-2', className)}>{children}</div>;
}

/** 一个字段 = 上标签、下控件；`wide` 的长字段（描述、上传区）跨满两列。 */
export function FormField({
  label,
  htmlFor,
  hint,
  wide = false,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  wide?: boolean;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className={cn('grid gap-2', wide && 'md:col-span-2', className)}>
      <Label htmlFor={htmlFor} className="flex items-center">
        <span>{label}</span>
        {hint ? <Hint text={hint} /> : null}
      </Label>
      {children}
    </div>
  );
}
