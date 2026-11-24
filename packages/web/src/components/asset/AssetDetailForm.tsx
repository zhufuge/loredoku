import { useEffect, useState } from 'react';
import {
  ASSET_TYPES,
  ASSET_TYPE_LABELS,
  DEFAULT_ASSET_VARIANT_NAME,
  assetHasAppearance,
  blockingFor,
  decorationFor,
  type Asset,
  type AssetVariant,
} from '@loredoku/shared';
import { AssetVariantCard } from '@/components/asset/AssetVariantCard';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FormActions, FormField, FormGrid, FormSection } from '@/components/ui/form-section';
import { Input } from '@/components/ui/input';
import { SegmentedRadio } from '@/components/ui/segmented-radio';
import {
  useCreateAssetVariant,
  useDeleteAssetVariant,
  useSetAssetActive,
  useUpdateAsset,
} from '@/hooks/useAssets';

/** FEAT-O11: the type as radio buttons (背景 / 物品). */
const ASSET_TYPE_OPTIONS = ASSET_TYPES.map((value) => ({
  value,
  label: ASSET_TYPE_LABELS[value],
}));

interface AssetDetailFormProps {
  asset: Asset;
  onRequestDelete: (asset: Asset) => void;
}

/** v0.6.1 (docs/v0.6.1.md §8.4): the pane splits in two.；**资源区** — identity and behaviour only: name / type / blocking.；**形态区** — one card per variant; each card owns its look. (v0.7.6: the footprint left both the data and the card; where an item sits and how big it draws is the placement's business.) */
export function AssetDetailForm({ asset, onRequestDelete }: AssetDetailFormProps): JSX.Element {
  const [name, setName] = useState(asset.name);
  const [type, setType] = useState(asset.type);
  const [blocking, setBlocking] = useState(asset.blocking);
  const [decoration, setDecoration] = useState(asset.decoration === true);
  const [deleteTarget, setDeleteTarget] = useState<AssetVariant | null>(null);

  const updateMutation = useUpdateAsset();
  const activeMutation = useSetAssetActive();
  const createVariantMutation = useCreateAssetVariant();
  const deleteVariantMutation = useDeleteAssetVariant();

  /** 只在换成**另一个资源**时用服务器值重置表单。 依赖 `asset.updatedAt` 会让「启用 / 停用」「添加形态」「删除形态」这些同样会重取的动作，把用户改了一半的名字 / 类型按回服务器值。 表单是草稿，后台刷新不该写它。 */
  /* oxlint-disable react-hooks/exhaustive-deps -- 只在换资源时按服务器值重置，同一条资源的刷新不该覆盖草稿 */
  useEffect(() => {
    setName(asset.name);
    setType(asset.type);
    setBlocking(asset.blocking);
    setDecoration(asset.decoration === true);
  }, [asset.id]);
  /* oxlint-enable react-hooks/exhaustive-deps */

  const saving = updateMutation.isPending;
  // An asset needs a look somewhere before it can be enabled.
  const activatable = assetHasAppearance(asset);
  const blockable = type === 'item';
  const canDeleteVariant = asset.variants.length > 1;

  const handleSave = async (): Promise<void> => {
    try {
      await updateMutation.mutateAsync({
        id: asset.id,
        payload: {
          name: name.trim(),
          type,
          blocking: blockingFor(type, blocking),
          decoration: decorationFor(type, decoration),
        },
      });
    } catch {
      return;
    }
  };

  /** 新形态不带任何外观，名字取「形态 N」，撞名由服务端 409 兜底。 */
  const handleAddVariant = (): void => {
    const taken = new Set(asset.variants.map((variant) => variant.name));
    let suggestion = DEFAULT_ASSET_VARIANT_NAME;
    let index = asset.variants.length + 1;
    while (taken.has(suggestion)) {
      suggestion = `形态 ${index}`;
      index += 1;
    }
    createVariantMutation.mutate({
      assetId: asset.id,
      payload: { name: suggestion },
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{asset.name}</h2>
        </div>
        <div className="flex items-center gap-2">
          {asset.isActive ? (
            <>
              <span className="rounded bg-success/10 px-1.5 py-0.5 text-2xs text-success">
                启用中
              </span>
              <Button
                variant="outline"
                disabled={activeMutation.isPending}
                onClick={() => activeMutation.mutate({ id: asset.id, active: false })}
              >
                停用
              </Button>
            </>
          ) : (
            <>
              <span className="rounded bg-muted px-1.5 py-0.5 text-2xs text-muted-foreground">
                {activatable ? '已停用' : '未启用'}
              </span>
              <Button
                variant="outline"
                disabled={activeMutation.isPending || !activatable}
                title={activatable ? undefined : '请先给至少一个形态上传图片或选择纯色块颜色后再启用'}
                onClick={() => activeMutation.mutate({ id: asset.id, active: true })}
              >
                启用
              </Button>
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => onRequestDelete(asset)}
              >
                删除
              </Button>
            </>
          )}
        </div>
      </div>

      <FormSection title="基本信息">
        <FormGrid>
          <FormField label="名称" htmlFor="asset-name">
            <Input
              id="asset-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>

          {/* v0.8.5 §8：编码是**信息**，不是标题的附注 —— 它跟名称并排站在基本信息里，
              只读即可（不用再写一行「不可修改」，改不动这件事由框本身表达）。
              用 `readOnly` 而不是 `disabled`：值还要能选中、复制到联动的 JSON 里。 */}
          <FormField label="编码" htmlFor="asset-code">
            <Input
              id="asset-code"
              value={asset.code}
              readOnly
              aria-readonly
              className="font-mono text-muted-foreground"
            />
          </FormField>

          <FormField label="类型" wide={!blockable}>
            <div className="flex h-10 items-center">
              {/* FEAT-O11 (docs/v0.5.4.md §5.4): buttons instead of a dropdown. */}
              <SegmentedRadio
                ariaLabel="类型"
                value={type}
                options={ASSET_TYPE_OPTIONS}
                onChange={(next) => setType(next as Asset['type'])}
              />
            </div>
          </FormField>
          {/* 背景资源铺满整格，「阻挡 / 背景修饰」这两个开关只对物品有意义。 */}
          {blockable ? (
            <FormField label="行为">
              <div className="flex h-10 flex-wrap items-center gap-x-6 gap-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={blocking}
                    onChange={(event) => setBlocking(event.target.checked)}
                    className="h-4 w-4"
                  />
                  阻挡
                </label>
                {/* 勾选后这个物品放在「背景修饰层」——与背景、物品同格共存。 */}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={decoration}
                    onChange={(event) => setDecoration(event.target.checked)}
                    className="h-4 w-4"
                  />
                  背景修饰
                </label>
              </div>
            </FormField>
          ) : null}
        </FormGrid>

        <FormActions>
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? '保存中…' : '保存'}
          </Button>
        </FormActions>
      </FormSection>

      <FormSection
        title="形态"
        description="每个形态有自己的外观；放置时从这些形态里任选其一。"
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={createVariantMutation.isPending}
            onClick={handleAddVariant}
          >
            {createVariantMutation.isPending ? '添加中…' : '添加形态'}
          </Button>
        }
      >
        <div className="grid gap-3">
          {asset.variants.map((variant) => (
            <AssetVariantCard
              key={variant.id}
              asset={asset}
              variant={variant}
              canDelete={canDeleteVariant}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      </FormSection>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteVariantMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除形态「{deleteTarget?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              画布上已放置的占位不受影响；若该形态正被地图使用，服务端会拒绝删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteVariantMutation.isPending}>取消</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteVariantMutation.isPending}
              onClick={() => {
                if (!deleteTarget) return;
                deleteVariantMutation.mutate(
                  { assetId: asset.id, variantId: deleteTarget.id },
                  { onSuccess: () => setDeleteTarget(null) },
                );
              }}
            >
              {deleteVariantMutation.isPending ? '删除中…' : '删除'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
