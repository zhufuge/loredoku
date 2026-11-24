import { useEffect, useState } from 'react';
import { fontFamilyStack, type Theme } from '@loredoku/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ColorField } from '@/components/ui/color-input';
import { FormField, FormGrid } from '@/components/ui/form-section';
import { useUpdateTheme } from '@/hooks/useThemes';
import { fontFamilyLabel, fontFamilyOptions } from '@/lib/fonts';
import { CardHead } from './ThemeOverviewParts';
import { useThemeSection } from './ThemeSections';

/** 选色的起点。石青是浅色下的 `--primary`，第一次按下取色器就从这里开始 —— 它不是「默认识别色」，只是不让取色器从一个随机黑开始。 */
const ACCENT_FALLBACK = '#326385';

/** 名称 / 编码 / 描述 / 识别色。原来是「编辑信息」弹窗；v0.12.1 起直接改在页上， 保存仍在同一个分区里 —— 名称不能为空，写一半不该落库。 `code` 只读：它进 URL 与资源包 manifest，改一次就让所有已发出的链接与包对不上号。 `data` 是整份覆盖，所以保存要把当前 `data` 铺开再改 `accent`。 */
export function ThemeInfoSection({ theme }: { theme: Theme }): JSX.Element {
  const [name, setName] = useState(theme.name);
  const [description, setDescription] = useState(theme.description ?? '');
  /** `null` = 没有门牌色。与「选了某个颜色」是两回事，保存时分别落成「删键」与「写值」。 */
  const [accent, setAccent] = useState<string | null>(theme.data.accent ?? null);
  /** 空串 = 写这个键：列表页标题回落到页面自己的衬线。 */
  const [fontFamily, setFontFamily] = useState(theme.data.fontFamily ?? '');
  const update = useUpdateTheme(theme.code, '基本信息');

  // 主题在别处更新（或保存成功回来）时，草稿重新对齐。
  useEffect(() => {
    setName(theme.name);
    setDescription(theme.description ?? '');
    setAccent(theme.data.accent ?? null);
    setFontFamily(theme.data.fontFamily ?? '');
  }, [theme.name, theme.description, theme.data.accent, theme.data.fontFamily]);

  const dirty =
    name !== theme.name ||
    description !== (theme.description ?? '') ||
    accent !== (theme.data.accent ?? null) ||
    fontFamily !== (theme.data.fontFamily ?? '');

  function restore(): void {
    setName(theme.name);
    setDescription(theme.description ?? '');
    setAccent(theme.data.accent ?? null);
    setFontFamily(theme.data.fontFamily ?? '');
  }

  async function submit(): Promise<void> {
    const data: Record<string, unknown> = { ...theme.data };
    if (accent) data['accent'] = accent;
    else delete data['accent'];
    if (fontFamily) data['fontFamily'] = fontFamily;
    else delete data['fontFamily'];
    try {
      await update.mutateAsync({
        name: name.trim(),
        description: description.trim().length > 0 ? description.trim() : null,
        data,
      });
    } catch {
      // 提示由 `useUpdateTheme` 的 onError 统一弹出。
      return;
    }
  }

  /** 「默认（衬线）」= 不写这个键：旧主题与新主题在这一格上都长得一样。 */
  const fontOptions = [
    { value: '', label: '默认（衬线）' },
    ...fontFamilyOptions().map((option) => ({ value: option.value, label: option.label })),
  ];
  if (fontFamily && !fontOptions.some((option) => option.value === fontFamily)) {
    fontOptions.push({ value: fontFamily, label: `${fontFamilyLabel(fontFamily)}（当前）` });
  }

  useThemeSection(
    'info',
    '基本信息',
    { dirty, blocked: name.trim().length === 0 },
    submit,
    restore,
  );

  return (
    <Card id="info" className="scroll-mt-24 space-y-4 px-4 py-4">
      <CardHead title="基本信息" />
      <FormGrid>
        <FormField label="名称" htmlFor="theme-name">
          <Input id="theme-name" value={name} onChange={(event) => setName(event.target.value)} />
          {name.trim().length === 0 ? (
            <p className="text-2xs text-destructive">名称不能为空</p>
          ) : null}
        </FormField>
        <FormField label="编码">
          <span className="flex h-10 items-center font-mono text-xs text-muted-foreground">
            {theme.code}
          </span>
        </FormField>
        <FormField label="描述" htmlFor="theme-description" wide>
          <Input
            id="theme-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="可选：一句话说明这个空间"
          />
        </FormField>
        <FormField label="识别色" wide>
          <div className="flex h-10 items-center gap-2">
            {accent ? (
              <>
                <ColorField id="theme-accent" label="识别色" value={accent} commit={setAccent} />
                <button
                  type="button"
                  className="text-2xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  onClick={() => setAccent(null)}
                >
                  清除
                </button>
              </>
            ) : (
              /* 没设过就不先摆一个色块 —— 一进门就是某个颜色，等于替作者做了决定。 */
              <Button
                id="theme-accent"
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAccent(ACCENT_FALLBACK)}
              >
                选一个颜色
              </Button>
            )}
          </div>
        </FormField>
        <FormField label="主题字体" htmlFor="theme-title-font-family" wide>
          <div className="space-y-1.5">
            <Select
              id="theme-title-font-family"
              value={fontFamily}
              onChange={(event) => setFontFamily(event.target.value)}
              className="h-10 w-56 text-sm"
            >
              {fontOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <span className="block text-xs text-muted-foreground">
              预览：
              <span style={{ fontFamily: fontFamilyStack(fontFamily || 'serif') }}>{theme.name}</span>
            </span>
          </div>
        </FormField>
      </FormGrid>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={!dirty || update.isPending}
          onClick={restore}
        >
          还原草稿
        </Button>
        <div className="flex items-center gap-3">
          {dirty ? <span className="text-2xs text-muted-foreground">有未保存的改动</span> : null}
          <Button
            type="button"
            size="sm"
            disabled={!dirty || name.trim().length === 0 || update.isPending}
            onClick={() => void submit()}
          >
            {update.isPending ? '保存中…' : '保存'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
