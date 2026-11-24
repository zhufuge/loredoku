import { useEffect, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';import {
  DEFAULT_DIFFICULTY_TIERS,
  THEME_DIFFICULTY_TIER_MAX,
  difficultySwatchColor,
  nextDifficultyLevel,
  resolveDifficultyTiers,
  type Theme,
  type ThemeDifficultyTier,
} from '@loredoku/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ColorField } from '@/components/ui/color-input';
import { IconButton } from '@/components/ui/icon-button';
import { DifficultyBadge } from '@/components/game/DifficultyBadge';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useUpdateTheme } from '@/hooks/useThemes';
import { CardHead } from './ThemeOverviewParts';
import { useThemeSection } from './ThemeSections';

/** v0.12.1：难度分级从弹窗搬回页内，一行一档。 一档 = **数字 + 名字 + 可选颜色**。数字落进 `games.difficulty`，所以**不给改**： 库里那些关只记得数字，改一次就全对不上了。它同时是顺序 —— 列表按它排，删掉 中间一档也不必重新编号。新档的数字接在最大一档后面。 颜色可以不给：不给就按位置落在内置五档那条热力坡上，存量主题因此一个像素都不变； 「恢复内置五档」= 把 `difficultyLevels` 这个键删掉，回到「没配过」的状态 —— 比写一份和内置一模一样的数组干净：以后内置改了，这类主题跟着改。 */
export function DifficultyTiersSection({ theme }: { theme: Theme }): JSX.Element {
  const [tiers, setTiers] = useState<ThemeDifficultyTier[]>(() => [
    ...resolveDifficultyTiers(theme.data.difficultyLevels),
  ]);
  const [dirty, setDirty] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ThemeDifficultyTier | null>(null);
  const update = useUpdateTheme(theme.code, '难度分级');

  // 主题在别处更新（或保存成功回来）时，草稿重新对齐。
  useEffect(() => {
    setTiers([...resolveDifficultyTiers(theme.data.difficultyLevels)]);
    setDirty(false);
  }, [theme.data.difficultyLevels]);

  /** 只改名字 / 颜色 —— 档位数字是身份，界面上根本不给改。 */
  const patch = (level: number, next: Partial<ThemeDifficultyTier>): void => {
    setTiers((current) => current.map((row) => (row.level === level ? { ...row, ...next } : row)));
    setDirty(true);
  };

  async function submit(): Promise<void> {
    const data: Record<string, unknown> = { ...theme.data };
    /** 「和内置五档一模一样」才删键 —— 名字和**颜色**都要比。 少比一样就会把自定义档误判成内置档：改过名的档保存后名字变回内置名， 只改过颜色的档删掉键之后颜色也跟着没了。 */
    const isBuiltIn =
      tiers.length === DEFAULT_DIFFICULTY_TIERS.length &&
      tiers.every((tier, index) => {
        const builtin = DEFAULT_DIFFICULTY_TIERS[index];
        return (
          builtin !== undefined &&
          tier.level === builtin.level &&
          tier.label === builtin.label &&
          tier.color === undefined
        );
      });
    if (isBuiltIn) delete data['difficultyLevels'];
    else data['difficultyLevels'] = tiers;
    try {
      await update.mutateAsync({ data });
    } catch {
      return;
    }
    setDirty(false);
  }

  const tooFew = tiers.length === 0;
  const tooMany = tiers.length >= THEME_DIFFICULTY_TIER_MAX;
  const nextLevel = nextDifficultyLevel(tiers);

  /** 放弃全部时回到上次保存的那份。 */
  function discard(): void {
    setTiers([...resolveDifficultyTiers(theme.data.difficultyLevels)]);
    setDirty(false);
  }

  useThemeSection(
    'tiers',
    '难度分级',
    { dirty, blocked: tooFew || tiers.some((tier) => tier.label.trim().length === 0) },
    submit,
    discard,
  );

  return (
    <Card id="tiers" className="scroll-mt-24 space-y-4 px-4 py-4">
      <CardHead title="难度分级" />
      <p className="text-2xs leading-relaxed text-muted-foreground">
        数字是档位，落库的就是它，越大越难；名字与颜色只影响展示。颜色不改就沿用内置那五档的坡。
      </p>

      <ul className="space-y-2">
        {tiers.map((tier) => (
          <li key={tier.level} className="flex items-center gap-2">
            <span
              className="w-5 shrink-0 text-center font-mono text-2xs text-muted-foreground"
              title={`第 ${tier.level} 档`}
            >
              {tier.level}
            </span>
            <DifficultyBadge
              difficulty={tier.level}
              tiers={tiers}
              className="w-14 justify-center text-center"
            />
            <Input
              value={tier.label}
              aria-label={`第 ${tier.level} 档名称`}
              aria-invalid={tier.label.trim().length === 0}
              maxLength={12}
              onChange={(event) => patch(tier.level, { label: event.target.value })}
              className="h-7 min-w-0 max-w-md flex-1 text-sm aria-[invalid=true]:border-destructive"
            />
            <div className="ml-auto">
              <ColorField
                value={difficultySwatchColor(tiers, tier.level)}
                label={`第 ${tier.level} 档颜色`}
                commit={(color) => patch(tier.level, { color })}
              />
            </div>
            <IconButton
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              label="恢复默认色"
              variant="ghost"
              className="h-7 w-7 text-muted-foreground"
              disabled={tier.color === undefined}
              onClick={() => patch(tier.level, { color: undefined })}
            />
            <IconButton
              icon={<Trash2 className="h-3.5 w-3.5" />}
              label="删除这一档"
              variant="ghost"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              disabled={tiers.length <= 1}
              onClick={() => setPendingDelete(tier)}
            />
          </li>
        ))}
      </ul>

      {tiers.some((tier) => tier.label.trim().length === 0) ? (
        <p className="text-2xs text-destructive">档名不能为空</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={tooMany || update.isPending}
            onClick={() => {
              setTiers((current) => [...current, { level: nextLevel, label: `第 ${nextLevel} 档` }]);
              setDirty(true);
            }}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            添加一档
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            disabled={update.isPending}
            onClick={() => {
              setTiers([...DEFAULT_DIFFICULTY_TIERS]);
              setDirty(true);
            }}
          >
            换回内置五档
          </Button>
        </div>
        <div className="flex items-center gap-3">
          {dirty ? <span className="text-2xs text-muted-foreground">有未保存的改动</span> : null}
          <Button
            type="button"
            size="sm"
            disabled={
              !dirty || tooFew || update.isPending || tiers.some((tier) => tier.label.trim().length === 0)
            }
            onClick={() => void submit()}
          >
            {update.isPending ? '保存中…' : '保存'}
          </Button>
        </div>
      </div>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              删除「第 {pendingDelete?.level} 档 · {pendingDelete?.label}」？
            </AlertDialogTitle>
            <AlertDialogDescription>
              已部署的关卡仍记着这个数字，展示会退回默认色；新关卡不能再选这一档。还有关卡在用时，保存会被拦下并说明是哪几关。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              保留
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pendingDelete) {
                  setTiers((current) => current.filter((row) => row.level !== pendingDelete.level));
                  setDirty(true);
                }
                setPendingDelete(null);
              }}
            >
              删除
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
