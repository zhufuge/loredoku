import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import type { Character } from '@loredoku/shared';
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
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { CharacterDetailForm } from '@/components/character/CharacterDetailForm';
import { SearchInput } from '@/components/common/SearchInput';
import { CharacterListPanel } from '@/components/character/CharacterListPanel';
import { CreateCharacterDialog } from '@/components/character/CreateCharacterDialog';
import { PageHeader } from '@/components/layout/PageHeader';
import { useWorkspace } from '@/components/layout/WorkspaceContext';
import { ScopedEmpty } from '@/components/theme/ScopedEmpty';
import { useCharacterUsages, useCharacters, useDeleteCharacter } from '@/hooks/useCharacters';
import { LoredokuTick } from '@/components/common/LoredokuLoader';
import { sortByName } from '@/lib/nameOrder';
import { readSelection, writeSelection } from '@/lib/selectionCache';

type StatusFilter = 'all' | 'active' | 'inactive';

export function CharactersPage(): JSX.Element {
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  /** v0.8.0 §18：主题来自地址（`/:code/characters`）。 */
  const workspace = useWorkspace();
  const themeCode = workspace?.themeCode ?? null;
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id');
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (initialId !== null) {
      const id = Number(initialId);
      if (Number.isInteger(id)) return id;
    }
    return themeCode ? readSelection('characters', themeCode) : null;
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Character | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const params = useMemo(
    () => ({
      keyword: keyword || undefined,
      isActive: status === 'all' ? undefined : status === 'active',
      themeCode: themeCode ?? undefined,
    }),
    [keyword, status, themeCode],
  );

  const { data: rows, isLoading, isError, error, refetch } = useCharacters(params);
  /** 列表按名字排序（中文按拼音首字母）。 排在页面这一层而不是面板里 —— 下面那段「没选中就选第一个」挑的是 `characters[0]`，它得和列表第一行是同一份数据，否则打开页面时高亮的是一条、 详情里是另一条。 */
  const characters = useMemo(() => (rows ? sortByName(rows) : rows), [rows]);
  const { data: usages } = useCharacterUsages(deleteTarget?.id ?? null);
  const deleteMutation = useDeleteCharacter();
  const deleting = deleteMutation.isPending;

  useEffect(() => {
    document.title = workspace ? `${workspace.theme.name} · 角色 · 格物` : '角色 · 格物';
  }, [workspace]);

  useEffect(() => {
    if (characters && characters.length > 0) {
      const idParam = searchParams.get('id');
      if (idParam) {
        const id = Number(idParam);
        if (characters.some((character) => character.id === id)) {
          if (selectedId !== id) setSelectedId(id);
          return;
        }
      }
      if (!characters.some((character) => character.id === selectedId)) {
        setSelectedId(characters[0]!.id);
      }
    }
  }, [characters, searchParams, selectedId]);

  // v0.12.1：记住上次选中的角色，切页回来直接回到它。
  useEffect(() => {
    if (selectedId === null || !themeCode) return;
    writeSelection('characters', themeCode, selectedId);
  }, [selectedId, themeCode]);

  const selectedCharacter = characters?.find((character) => character.id === selectedId) ?? null;

  const selectCharacter = (id: number): void => {
    setSelectedId(id);
    setSearchParams({ id: String(id) }, { replace: true });
  };

  const runDelete = (options: { hard: boolean; clearReferences: boolean }): void => {
    if (!deleteTarget) return;
    deleteMutation.mutate(
      { id: deleteTarget.id, ...options },
      { onSuccess: () => setDeleteTarget(null) },
    );
  };

  function renderList(): JSX.Element {
    if (isLoading) {
      return (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : '加载失败'}
          </p>
          <Button variant="outline" onClick={() => void refetch()}>
            重试
          </Button>
        </Card>
      );
    }

    if (!characters || characters.length === 0) {
      if (keyword) {
        return (
          <Card className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">没有匹配的角色</p>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              新建角色
            </Button>
          </Card>
        );
      }
      return (
        <Card className="flex flex-col items-center p-8">
          <ScopedEmpty
            themeName={workspace?.theme.name ?? null}
            noun="角色"
            action="新建角色"
            onCreate={() => setCreateOpen(true)}
          />
        </Card>
      );
    }

    return (
      <CharacterListPanel
        characters={characters}
        selectedId={selectedId}
        initialScrollIndex={characters.findIndex((character) => character.id === selectedId)}
        onSelect={selectCharacter}
      />
    );
  }

  return (
    <section className="space-y-6">
      {/* v0.7.8 §10：与资源页同一套页头 —— 主操作在右，搜索行只留搜索。 */}
      <PageHeader
        title="角色"
        description="维护角色头像与描述，供谜题安排参与者使用。"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1 h-4 w-4" />
            新建角色
          </Button>
        }
      />

      <div className="space-y-4">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* v0.12.1：左栏是目录 —— 粘在视口里，高度撑到视口底（留 24px 间隙），列表自己滚。 */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)] lg:self-start">
          <SearchInput
            value={keywordInput}
            onValueChange={setKeywordInput}
            placeholder="搜索名称 / 编码"
          />
          {/* v0.7.8 §10：`w-auto` —— 与资源页的筛选行同一个处理：下拉按内容收窄，
              在 340px 窄栏里读成一个筛选芯片，而不是一条横贯整栏的空框。 */}
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className="w-auto"
          >
            <option value="all">全部状态</option>
            <option value="active">仅启用</option>
            <option value="inactive">仅停用</option>
          </Select>
          <div className="min-h-0 flex-1">{renderList()}</div>
        </div>

        <Card className="p-6">
          {selectedCharacter ? (
            <CharacterDetailForm
              character={selectedCharacter}
              onRequestDelete={setDeleteTarget}
            />
          ) : (
            <div className="flex h-full min-h-64 items-center justify-center text-sm text-muted-foreground">
              选择左侧角色进行编辑
            </div>
          )}
        </Card>
        </div>

        <CreateCharacterDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          defaultThemeCode={themeCode}
          onCreated={(id) => {
            setCreateOpen(false);
            setSelectedId(id);
            setSearchParams({ id: String(id) }, { replace: true });
          }}
        />
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent
          onEscapeKeyDown={(event) => {
            if (deleting) event.preventDefault();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>彻底删除角色「{deleteTarget?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              {usages && usages.length > 0
                ? `该角色正被 ${usages.length} 张地图使用（${usages
                    .map((usage) => usage.mapName)
                    .join('、')}）。删除将从数据库移除该角色，并从草稿中移除其放置与槽位。`
                : '删除后记录将从数据库中移除，且无法恢复。'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            {usages && usages.length > 0 ? (
              <Button
                variant="outline"
                disabled={deleting}
                onClick={() => runDelete({ hard: false, clearReferences: false })}
              >
                仅停用
              </Button>
            ) : null}
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() =>
                runDelete({ hard: true, clearReferences: Boolean(usages && usages.length > 0) })
              }
            >
              {deleting ? (
                <>
                  <LoredokuTick className="mr-1" />
                  删除中…
                </>
              ) : (
                '删除'
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
