import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAP_STYLE_DIFF_GROUPS, fontFamilyStack, type MapStyle, type Theme } from '@loredoku/shared';
import { useWorkspace } from '@/components/layout/WorkspaceContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ColorField, ColorInput } from '@/components/ui/color-input';
import { Hint } from '@/components/ui/hint';
import { NumberField, Row } from '@/components/map-editor/StyleFields';
import { useUpdateTheme } from '@/hooks/useThemes';
import { isValidShadowColor, isValidStyleColor, resolveMapStyle } from '@/lib/mapStyle';
import {
  resetThemeStyle,
  THEME_STYLE_FIELDS,
  THEME_STYLE_GROUP_HINTS,
  writeStyleValue,
  type ThemeStyleField,
} from '@/lib/themeStyleFields';
import { CardHead } from './ThemeOverviewParts';
import { useThemeSection } from './ThemeSections';

/** 光标那七个字段在抽屉里分属两个带框的小节 —— 鼠标框跟着指针走，操作框钉在 当前操作格上，两者只是碰巧都叫「框」。摊成七行平铺，作者读到「阻挡色」 得自己回想它属于哪一个。 */
const CURSOR_BOXES = [
  {
    key: 'mouseCursorBox',
    title: '鼠标光标框',
    hint: 'Mouse Cursor Box — 跟着指针走，画布最高层。',
  },
  {
    key: 'operationCursorBox',
    title: '操作光标框',
    hint: 'Operation Cursor Box — 钉在当前操作格上，画在网格线外侧。',
  },
] as const;

/** v0.12.1：地图初始样式从 384px 的弹窗搬回页内。 字段表来自 `THEME_STYLE_FIELDS`（同一份 `MAP_STYLE_FIELDS` + 各自怎么写）， 页面只负责排版；组名、顺序、解释都跟着字段走。 两条 `lg` 列放二十几行，不再有内层滚动；改的是整份草稿，保存才写回主题 —— 与弹窗时代同一个语义，只是入口少了一次点击。 */
export function ThemeStyleSection({ theme }: { theme: Theme }): JSX.Element {
  // 老主题的 `style` 可能是旧形状（缺 `canvasShadow`）；先解析补齐，
  // 否则字段表读 `canvasShadow.offset` 会拿到 undefined。
  const [style, setStyle] = useState<MapStyle>(() => resolveMapStyle(theme.data.style));
  const [dirty, setDirty] = useState(false);
  const mapsHref = useWorkspace()?.href('maps') ?? '/maps';
  const update = useUpdateTheme(theme.code, '地图初始样式');

  // 主题在别处更新（或保存成功回来）时，草稿重新对齐。
  useEffect(() => {
    setStyle(resolveMapStyle(theme.data.style));
    setDirty(false);
  }, [theme.data.style]);

  const set = (key: string, value: string | number | null): void => {
    setStyle((current) => writeStyleValue(current, key, value));
    setDirty(true);
  };

  async function submit(): Promise<void> {
    try {
      await update.mutateAsync({
        data: { ...theme.data, version: theme.data.version ?? 1, style },
      });
    } catch {
      return;
    }
    setDirty(false);
  }

  /** 放弃全部时回到上次保存的那份。 */
  function discard(): void {
    setStyle(resolveMapStyle(theme.data.style));
    setDirty(false);
  }

  /** 一组里的字段，顺序仍由 `MAP_STYLE_FIELDS` 决定 —— 页面不另排。 */
  const fieldsOf = (group: string): readonly ThemeStyleField[] =>
    THEME_STYLE_FIELDS.filter((field) => field.group === group);

  const renderField = (field: ThemeStyleField): JSX.Element => (
    <Row
      key={field.key}
      layout="page"
      htmlFor={field.kind === 'number' ? `theme-style-${field.key}` : undefined}
      label={field.label}
      hint={field.hint}
    >
      <StyleFieldControl
        field={field}
        value={field.read(style)}
        onChange={(next) => set(field.key, next)}
      />
    </Row>
  );

  useThemeSection('style', '地图初始样式', { dirty }, submit, discard);

  return (
    <Card id="style" className="scroll-mt-24 space-y-4 px-4 py-4">
      <CardHead title="地图初始样式" />
      <p className="text-2xs leading-relaxed text-muted-foreground">
        新建地图时带上的那套线、色与字号。「填入默认值」只改草稿，点保存才写回主题。
      </p>
      <StyleDraftPreview style={style} />
      <div className="flex justify-end">
        <Link
          to={mapsHref}
          className="rounded-sm text-2xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          去地图编辑器看效果（用已保存的样式）
        </Link>
      </div>
      <div className="space-y-4">
        {MAP_STYLE_DIFF_GROUPS.map((group) => (
          <section key={group} className="space-y-3">
            <h4 className="flex items-center border-b pb-1 text-xs font-medium text-foreground/70">
              <span>{group}</span>
              <Hint text={THEME_STYLE_GROUP_HINTS[group] ?? group} />
            </h4>
            {group === '光标' ? (
              <div className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
                {CURSOR_BOXES.map((box, index) => (
                  <div
                    key={box.key}
                    className={
                      index === 0
                        ? 'space-y-2'
                        : 'space-y-2 lg:border-l lg:border-border lg:pl-10'
                    }
                  >
                    <span className="flex items-center text-xs font-medium">
                      <span>{box.title}</span>
                      <Hint text={box.hint} />
                    </span>
                    <div className="grid gap-y-2">
                      {fieldsOf(group)
                        .filter((field) => field.key.startsWith(`${box.key}.`))
                        .map(renderField)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
                {fieldsOf(group).map(renderField)}
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          disabled={update.isPending}
          onClick={() => {
            setStyle((current) => resetThemeStyle(current));
            setDirty(true);
          }}
        >
          填入默认值
        </Button>
        <div className="flex items-center gap-3">
          {dirty ? <span className="text-2xs text-muted-foreground">有未保存的改动</span> : null}
          <Button
            type="button"
            size="sm"
            disabled={!dirty || update.isPending}
            onClick={() => void submit()}
          >
            {update.isPending ? '保存中…' : '保存'}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** 草稿速览：四个最常被追问「改完长什么样」的样本，用**当前草稿**画。 真塞进一张地图得把草稿一路传进编辑器；这里只回答线多粗、字多大、颜色对不对。 */
function StyleDraftPreview({ style }: { style: MapStyle }): JSX.Element {
  const grid = style.gridSeparator;
  const frame = style.canvasFrame;
  const label = style.regionLabel;
  const outline = style.itemOutline;
  return (
    <div
      className="grid grid-cols-2 gap-3 rounded-md border bg-muted/20 p-3 sm:grid-cols-4"
      aria-label="样式草稿速览"
    >
      <div className="flex flex-col items-center gap-2">
        <div
          className="h-10 w-16"
          style={{
            backgroundImage: `linear-gradient(to right, ${grid.color} ${grid.width}px, transparent 0), linear-gradient(to bottom, ${grid.color} ${grid.width}px, transparent 0)`,
            backgroundSize: '16px 16px',
          }}
        />
        <span className="text-2xs text-muted-foreground">网格</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div
          className="h-10 w-16"
          style={{ border: `${frame.width}px solid ${frame.color}` }}
        />
        <span className="text-2xs text-muted-foreground">外框</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        {(() => {
          const size = Math.min(label.fontSize ?? 12, 20);
          const stroke = label.strokeWidth
            ? label.strokeWidth * (size / Math.max(label.fontSize ?? size, 1))
            : 0;
          return (
            <span
              className="flex h-10 items-center"
              style={{
                fontFamily: fontFamilyStack(label.fontFamily || 'serif'),
                fontSize: size,
                color: label.color,
                WebkitTextStroke: stroke > 0 ? `${stroke}px ${label.strokeColor}` : undefined,
              }}
            >
              大观园
            </span>
          );
        })()}
        <span className="text-2xs text-muted-foreground">区域标签</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div
          className="h-10 w-16"
          style={{ border: `${outline.width}px solid ${outline.color}` }}
        />
        <span className="text-2xs text-muted-foreground">物品描边</span>
      </div>
    </div>
  );
}

/** 一个风格字段的控件：数字 / 颜色 / 阴影 / 字体名，四种，够覆盖整张字段表。 */
export function StyleFieldControl({
  field,
  value,
  onChange,
}: {
  field: (typeof THEME_STYLE_FIELDS)[number];
  value: string | number | null;
  onChange: (value: string | number | null) => void;
}): JSX.Element {
  if (field.kind === 'color') {
    const text = typeof value === 'string' ? value : '';
    return <ColorField label={field.label} value={text} commit={onChange} />;
  }

  if (field.kind === 'number') {
    /** `cellSize` 是唯一可空的字段，而它不在字段表里；`typeof` 的兜底留着，免得将来有字段的 `read` 返回 `null` 时把 `NaN` 送到输入框里。 */
    const numeric = typeof value === 'number' ? value : 0;
    return (
      <NumberField
        id={`theme-style-${field.key}`}
        value={numeric}
        min={field.min ?? 0}
        max={field.max ?? 999}
        step={field.step ?? 1}
        suffix={field.suffix}
        commit={(next) => {
          const clamped = Math.min(field.max ?? 999, Math.max(field.min ?? 0, next));
          onChange(clamped);
        }}
      />
    );
  }

  const text = typeof value === 'string' ? value : '';
  /** 阴影环允许 `rgba()` —— 抽屉那边是一组「色块 + 文本框」：色块给常见的不透明色， 文本框留给带透明度的写法。这里照抄同一副面孔，包括那条「不合法就不写回草稿」 的规矩：框里留着用户打的那半截，视觉上不跳，保存时 schema 仍是最后一道关。 */
  if (field.kind === 'shadow') {
    return (
      <div className="flex flex-wrap items-center gap-1">
        <ColorInput
          value={isValidStyleColor(text) ? text : '#000000'}
          onChange={onChange}
          aria-label={`${field.label}（取色）`}
        />
        <Input
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            if (!isValidShadowColor(next)) return;
            onChange(next);
          }}
          className="h-7 w-40 max-w-full font-mono text-2xs"
          aria-label={field.label}
        />
      </div>
    );
  }

  return (
    <Input
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        // 标尺符号允许留空（只显示数字），字体名之类仍然不许清空。
        if (!field.allowEmpty && next.trim().length === 0) return;
        onChange(next);
      }}
      maxLength={field.maxLength}
      className="h-7 w-40 max-w-full font-mono text-2xs"
      aria-label={field.label}
    />
  );
}
