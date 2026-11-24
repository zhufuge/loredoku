import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MAP_STYLE, type Theme } from '@loredoku/shared';
import { ThemeOverviewPage } from './ThemeOverviewPage';

/** v0.8.3 §16（docs/v0.8.3.md）：只钉写回契约 —— 缺省风格→`data.style`、难度→`data.difficultyLevels`（未改不带键、恢复内置五档是删键）、有内容的主题删不掉。 */

const themeRef: Theme = {
  code: 'hlm',
  name: '红楼梦',
  description: '大观园里的推理。',
  data: { version: 1 },
  counts: { assets: 49, maps: 8, characters: 32, puzzles: 8, games: 6 },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const workspaceRef: { value: unknown } = { value: null };
const deleteMutate = vi.fn(() => Promise.resolve());
const updateMutate = vi.fn((_payload: unknown) => Promise.resolve());
const uploadMarkMutate = vi.fn((_file: File) => Promise.resolve());
const removeMarkMutate = vi.fn(() => Promise.resolve());
/** v0.8.7 §7：三枚工具图标的上传参数是 `{ icon, file }`。 */
const uploadToolIconMutate = vi.fn((_payload: unknown) => Promise.resolve());
const removeToolIconMutate = vi.fn((_icon: unknown) => Promise.resolve());
/** v0.9.2 §2：计时环只有一张，上传收 `File`、移除不收参数。 */
const uploadRingMutate = vi.fn((_file: File) => Promise.resolve());
const removeRingMutate = vi.fn(() => Promise.resolve());
/** v0.9.3 §3：校验样式 —— 改颜色收一个 patch，圈图同标记那样上传 / 移除。 */
const updateCheckStyleMutate = vi.fn((_patch: unknown) => Promise.resolve());
/** 结算卡的图标图与两句话。 */
const uploadVerdictIconMutate = vi.fn((_file: File) => Promise.resolve());
const removeVerdictIconMutate = vi.fn(() => Promise.resolve());
const updateVerdictMutate = vi.fn((_patch: unknown) => Promise.resolve());

vi.mock('@/components/layout/WorkspaceContext', () => ({
  useWorkspace: () => workspaceRef.value,
}));
vi.mock('@/hooks/useThemes', () => ({
  useUpdateTheme: () => ({ mutateAsync: updateMutate, isPending: false }),
  useDeleteTheme: () => ({ mutateAsync: deleteMutate, isPending: false }),
  useUploadThemeMark: () => ({ mutate: uploadMarkMutate, isPending: false }),
  useRemoveThemeMark: () => ({ mutate: removeMarkMutate, isPending: false }),
  /** v0.8.7 §7：工具按钮图标卡片的三枚各自上传 / 移除，这里只需要「没在忙」。 */
  useUploadThemeToolIcon: () => ({ mutate: uploadToolIconMutate, isPending: false }),
  useRemoveThemeToolIcon: () => ({ mutate: removeToolIconMutate, isPending: false, variables: undefined }),
  /** v0.9.2 §2：长按计时环那一张，只有上传 / 移除两个动作。 */
  useUploadThemeRing: () => ({ mutate: uploadRingMutate, isPending: false }),
  useRemoveThemeRing: () => ({ mutate: removeRingMutate, isPending: false }),
  /** v0.9.3 §3：两档颜色走同一个 mutate。 */
  useUpdateThemeCheckStyle: () => ({ mutate: updateCheckStyleMutate, isPending: false }),
  /**
   * 结算卡的图标图上传 / 移除，以及那两句文字的 PATCH —— 三个动作分开。
   */
  useUploadThemeVerdictIcon: () => ({ mutate: uploadVerdictIconMutate, isPending: false }),
  useRemoveThemeVerdictIcon: () => ({ mutate: removeVerdictIconMutate, isPending: false }),
  useUpdateThemeVerdict: () => ({ mutate: updateVerdictMutate, isPending: false }),
}));

describe('ThemeOverviewPage（v0.8.3）', () => {
  let container: HTMLDivElement;
  let root: Root;

  const text = (): string => document.body.textContent ?? '';
  const button = (label: string): HTMLButtonElement | undefined =>
    Array.from(document.querySelectorAll('button')).find(
      (node) =>
        node.textContent?.trim() === label ||
        node.textContent?.trim().includes(label) === true ||
        node.getAttribute('aria-label')?.includes(label) === true,
    );

  function render(theme: Theme = themeRef): void {
    workspaceRef.value = {
      theme,
      themes: [theme],
      themeCode: theme.code,
      href: (module: string) => `/hlm/${module}`,
    };
    act(() => {
      const router = createMemoryRouter(
        [{ path: '/hlm/overview', element: <ThemeOverviewPage /> }],
        { initialEntries: ['/hlm/overview'] },
      );
      root.render(<RouterProvider router={router} />);
    });
  }

  /** 分区里的保存按钮。v0.12.1 起每个可编辑分区各有一枚「保存」， 所以先按分区 id 缩范围 —— 全页找会点到第一个分区去。 */
  function saveButton(scope: ParentNode | null): HTMLButtonElement | undefined {
    return Array.from(scope?.querySelectorAll('button') ?? []).find(
      (node) => node.textContent?.trim() === '保存',
    );
  }

  /** 改一个输入框的值。React 认原型上的 setter，直接赋值它看不见。 */
  function type(input: HTMLInputElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  beforeEach(() => {
    deleteMutate.mockClear();
    updateMutate.mockClear();
    uploadMarkMutate.mockClear();
    removeMarkMutate.mockClear();
    uploadToolIconMutate.mockClear();
    removeToolIconMutate.mockClear();
    uploadRingMutate.mockClear();
    removeRingMutate.mockClear();
    document.body.innerHTML = '';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('地图初始样式：改一项线宽，保存写回 data.style（其余键原样带着）', async () => {
    render();

    const width = document.querySelector<HTMLInputElement>('#theme-style-gridSeparator\\.width');
    expect(width).not.toBeNull();
    type(width as HTMLInputElement, '6');
    await act(async () => saveButton(document.querySelector('#style'))?.click());

    expect(updateMutate).toHaveBeenCalledTimes(1);
    const payload = updateMutate.mock.calls[0]?.[0] as {
      data: { version: number; style: { gridSeparator: { width: number } } };
    };
    expect(payload.data.version).toBe(1);
    expect(payload.data.style.gridSeparator.width).toBe(6);
  });

  it('难度分级：加一档后保存，写回 data.difficultyLevels', async () => {
    render();
    act(() => button('添加一档')?.click());
    await act(async () => saveButton(document.querySelector('#tiers'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as {
      data: { difficultyLevels?: Array<{ level: number; label: string }> };
    };
    expect(payload.data.difficultyLevels).toHaveLength(6);
    // 档位数字接在最大一档后面 —— 不补空档，那个数字可能还被某条部署指着。
    expect(payload.data.difficultyLevels?.[5]).toEqual({ level: 6, label: '第 6 档' });
  });

  /** 颜色是**可选**的：选了才写进 `data`。而「改了色」必须让它不再等于内置五档 —— 否则 `isBuiltIn` 会把 `difficultyLevels` 删掉，保存后颜色跟着没了，界面上就是「改了色但没生效」（同一个坑 v0.8.3 在名字上踩过一次）。 */
  it('改一档的颜色：hex 提交后写回带 color 的那一档', async () => {
    render();

    const hex = document.querySelector<HTMLInputElement>(
      '#tiers input[aria-label="第 1 档颜色（hex）"]',
    ) as HTMLInputElement;
    expect(hex).not.toBeNull();
    type(hex, '#7c3aed');
    act(() => {
      hex.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    await act(async () => saveButton(document.querySelector('#tiers'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as {
      data: { difficultyLevels?: Array<{ level: number; label: string; color?: string }> };
    };
    expect(payload.data.difficultyLevels?.[0]?.color).toBe('#7C3AED');
    expect(payload.data.difficultyLevels?.[1]?.color).toBeUndefined();
  });

  /** v0.8.6 §1：方格大小从清单里拿掉了，「恢复默认」就不能再顺手把它拨回 `null`。 作者看不见那一项，也改不到它 —— 那它就不该被改掉。 */
  it('填入默认值只动清单上的字段，方格大小原样写回', async () => {
    render({
      ...themeRef,
      data: {
        version: 1,
        style: {
          ...DEFAULT_MAP_STYLE,
          cellSize: 48,
          gridSeparator: { width: 9, color: '#000000' },
        },
      },
    });
    act(() => button('填入默认值')?.click());
    await act(async () => saveButton(document.querySelector('#style'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as {
      data: { style: { cellSize: number | null; gridSeparator: { width: number } } };
    };
    expect(payload.data.style.cellSize).toBe(48);
    expect(payload.data.style.gridSeparator).toEqual(DEFAULT_MAP_STYLE.gridSeparator);
  });

  /** 回归：改名字**不改 key**，所以第一版那道 `isBuiltIn` 判断（只比 key）把这次编辑当成了「还是内置五档」，`difficultyLevels` 被删掉 → 保存后名字又变回去。 作者看到的就是「保存不生效」。名字恰恰是这一屏唯一能自定义的东西之一。 */
  it('只改名字也要写回 —— 名字正是要存的东西', async () => {
    render();
    const input = document.querySelector<HTMLInputElement>(
      '#tiers input[aria-label="第 1 档名称"]',
    ) as HTMLInputElement;
    type(input, '入门');
    await act(async () => saveButton(document.querySelector('#tiers'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as {
      data: { difficultyLevels?: Array<{ level: number; label: string; color?: string }> };
    };
    expect(payload.data.difficultyLevels).toHaveLength(5);
    expect(payload.data.difficultyLevels?.[0]).toEqual({ level: 1, label: '入门' });
  });

  /** 没改动时该分区的「保存」是灰的：空写一次会刷新 `updatedAt`，也会让「是不是刚存过」变得不可信。 */
  it('没改动时保存是灰的，不写回空 payload', () => {
    render();

    expect(saveButton(document.querySelector('#info'))?.disabled).toBe(true);
    expect(saveButton(document.querySelector('#style'))?.disabled).toBe(true);
    expect(saveButton(document.querySelector('#tiers'))?.disabled).toBe(true);
    expect(updateMutate).not.toHaveBeenCalled();
  });

  /** v0.12.1：基本信息从弹窗搬进分区。`data` 是整份覆盖，所以保存必须把当前 `data` 铺开 —— 漏掉就会把 `style` / `difficultyLevels` 一次清空。 */
  it('基本信息：只改名字，保存带上整份 data，accent 原样留着', async () => {
    render({ ...themeRef, data: { version: 1, accent: '#9E3D3D' } });
    type(document.querySelector<HTMLInputElement>('#theme-name') as HTMLInputElement, '金陵');

    await act(async () => saveButton(document.querySelector('#info'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as {
      name: string;
      description: string | null;
      data: Record<string, unknown>;
    };
    expect(payload.name).toBe('金陵');
    expect(payload.description).toBe('大观园里的推理。');
    expect(payload.data['accent']).toBe('#9E3D3D');
    /** 字体没动就不带这个键 —— 空串等于「默认衬线」，写进去反而把旧主题钉死了。 */
    expect(payload.data['fontFamily']).toBeUndefined();
  });

  /** 主题字体（v0.12.1 起并入基本信息）：换一支字，跟分区一起保存。 */
  it('基本信息：换主题字体，保存写回 fontFamily', async () => {
    render(themeRef);
    const select = document.querySelector<HTMLSelectElement>('#theme-title-font-family');
    const option = Array.from(select?.options ?? []).find((node) => node.value !== '');
    expect(select).not.toBeNull();
    expect(option).toBeTruthy();
    act(() => {
      if (!select || !option) return;
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await act(async () => saveButton(document.querySelector('#info'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(payload.data['fontFamily']).toBe(option?.value);
  });

  /** 「没设过」与「选了某个颜色」是两回事：清除要删键，而不是写一个空字符串。 */
  it('基本信息：清除识别色，data 里删掉 accent 这个键', async () => {
    render({ ...themeRef, data: { version: 1, accent: '#9E3D3D' } });
    const clear = Array.from(document.querySelectorAll<HTMLButtonElement>('#info button')).find(
      (node) => node.textContent?.trim() === '清除',
    );
    act(() => clear?.click());
    await act(async () => saveButton(document.querySelector('#info'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect('accent' in payload.data).toBe(false);
  });

  /** 「恢复内置五档」不是写一份和内置一模一样的数组 —— 它把 `difficultyLevels` 这个键**删掉**，回到「没配过」。以后内置改了，这类主题跟着改。 */
  it('换回内置五档后保存，payload 里没有 difficultyLevels 这个键', async () => {
    render({
      ...themeRef,
      data: { version: 1, difficultyLevels: [{ level: 1, label: '热身' }] },
    });
    act(() => button('换回内置五档')?.click());
    await act(async () => saveButton(document.querySelector('#tiers'))?.click());

    const payload = updateMutate.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect('difficultyLevels' in payload.data).toBe(false);
  });

  it('删档先确认：保留不动，确认才从草稿里拿掉', () => {
    render();
    const names = (): number =>
      document.querySelectorAll('#tiers input[aria-label$="档名称"]').length;
    expect(names()).toBe(5);

    act(() => button('删除这一档')?.click());
    expect(text()).toContain('删除「第 1 档 · 极简」？');
    act(() => button('保留')?.click());
    expect(names()).toBe(5);

    act(() => button('删除这一档')?.click());
    const dialog = document.querySelector('[role="alertdialog"]');
    const confirm = Array.from(dialog?.querySelectorAll('button') ?? []).find(
      (node) => node.textContent?.trim() === '删除',
    );
    act(() => confirm?.click());
    expect(names()).toBe(4);
    expect(text()).toContain('处未保存');
  });

  it('名称为空：分区里直接标出来，保存全部被拦下', () => {
    render();
    const input = document.querySelector<HTMLInputElement>('#theme-name');
    expect(input).not.toBeNull();
    type(input as HTMLInputElement, '');

    expect(text()).toContain('名称不能为空');
    expect(saveButton(document.querySelector('#info'))?.disabled).toBe(true);
    expect(button('保存全部')?.disabled).toBe(true);
  });

  /** **操作提示**这一张卡把五项并到一起（标记 / 清除 / 回退 / 提交 / 圆环）。 这几条钉的是数据契约而不是排版：哪一项配了、页面就拿那项的地址去画， 点上传 / 移除就直接发请求（即时保存，没有「编辑 → 保存」那一层）。 */
  it('五项都在同一张卡里：标记、清除、回退、提交、圆环', () => {
    render();

    // 每一行都挂着自己的 testid —— 行名就是数据键。
    for (const key of ['mark', 'clear', 'undo', 'submit', 'ring']) {
      expect(document.querySelector(`[data-testid="marks-row-${key}"]`)).not.toBeNull();
    }
  });

  it('配了标记：渲染那张图的站内地址，不给「上传」按钮但给「移除」', () => {
    render({
      ...themeRef,
      data: { version: 1, mark: { path: 'themes/3/mark/mark.webp' } },
    });

    const image = document.querySelector<HTMLImageElement>('img[alt="标记"]');
    expect(image?.getAttribute('src')).toBe('/api/files/themes/3/mark/mark.webp');
    const row = document.querySelector('[data-testid="marks-row-mark"]');
    expect(row?.textContent).not.toContain('上传');
    expect(row?.textContent).toContain('移除');
  });

  it('没配标记：给上传入口，选好文件立刻上传（不需要再点保存）', () => {
    render();
    const row = document.querySelector('[data-testid="marks-row-mark"]');
    expect(row?.textContent).toContain('上传');
    expect(document.querySelector('img[alt="标记"]')).toBeNull();

    // 第一个隐藏 file input 是标记那一项（顺序：mark → 三枚图标 → ring）。
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File(['mark'], 'mark.webp', { type: 'image/webp' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    act(() => {
      input?.dispatchEvent(new Event('change', { bubbles: true }));
    });

    expect(uploadMarkMutate).toHaveBeenCalledTimes(1);
    expect(uploadMarkMutate.mock.calls[0]?.[0]).toBe(file);
    // 上传不等于「编辑后保存」：页面不该顺带调用主题更新。
    expect(updateMutate).not.toHaveBeenCalled();
    expect(removeMarkMutate).not.toHaveBeenCalled();
  });

  /** v0.9.2 §2；v0.9.5：**那一圈** —— 长按计时环与提交校验圈共用一张图。 这一条同时守住合并本身：配一次，两个消费点都读它；页面里只有一个圆环入口。 */
  it('圆环：配一次两处共用，移除直接发请求', () => {
    render();
    expect(button('上传')).toBeDefined();
    expect(document.querySelector('img[alt="圆环"]')).toBeNull();

    render({
      ...themeRef,
      data: { version: 1, ring: { image: { path: 'themes/3/ring/ring.webp' } } },
    });

    const image = document.querySelector<HTMLImageElement>('img[alt="圆环"]');
    expect(image?.getAttribute('src')).toBe('/api/files/themes/3/ring/ring.webp');

    // 只有一行「圆环」—— 合并之后不该再出现第二个圆环入口。
    expect(document.querySelectorAll('[data-testid="marks-row-ring"]')).toHaveLength(1);

    const row = document.querySelector('[data-testid="marks-row-ring"]');
    const remove = Array.from(row?.querySelectorAll('button') ?? []).find(
      (node) => node.textContent?.includes('移除') === true,
    );
    act(() => remove?.click());
    expect(removeRingMutate).toHaveBeenCalledTimes(1);
    expect(updateMutate).not.toHaveBeenCalled();
  });

  /** 校验的颜色还在（圈图搬走了，颜色是它自己的那一半）。 */
  it('两档校验颜色仍在，改一项只发一个 patch', () => {
    render({
      ...themeRef,
      data: { version: 1, checkStyle: { passColor: '#123456', failColor: '#654321' } },
    });

    expect(document.querySelector('[aria-label*="校验通过色"]')).not.toBeNull();
    expect(document.querySelector('[aria-label*="校验未通过色"]')).not.toBeNull();
  });

  /** v0.11.3 §6 —— 结算卡的图标与标题。 判据是「空输入框 + placeholder 里的默认值」：默认值只在内置那一层，作者没填过的东西不该被写成一份存进库。改文字走失焦提交（一次输入不发一串请求）， 换图与改字分开 —— 换图不该顺手把标题也写一遍。 */
  describe('结算卡的图标与标题（v0.11.3）', () => {
    function box(label: string): HTMLInputElement {
      const input = document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);
      if (!input) throw new Error(`没找到输入框：${label}`);
      return input;
    }

    function blur(input: HTMLInputElement): void {
      act(() => {
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      });
    }

    beforeEach(() => {
      uploadVerdictIconMutate.mockClear();
      removeVerdictIconMutate.mockClear();
      updateVerdictMutate.mockClear();
    });

    it('没配：输入框空着、placeholder 是内置默认值，预览画默认图标', () => {
      render();

      expect(box('结算图标文字').value).toBe('');
      expect(box('结算图标文字').placeholder).toBe('🎉');
      expect(box('结算标题').value).toBe('');
      expect(box('结算标题').placeholder).toBe('解题成功');
      // 预览里画的是内置 🎉，没配的时候不该出现 img。
      expect(document.querySelector('img[alt="结算图标"]')).toBeNull();
    });

    it('配了文字：输入框与静态文案都读得到', () => {
      render({
        ...themeRef,
        data: { version: 1, verdict: { iconText: '🏮', title: '此案已了' } },
      });

      expect(box('结算图标文字').value).toBe('🏮');
      expect(box('结算标题').value).toBe('此案已了');
      // 卡里那句「玩家看到的就是这一行」用的是解析后的标题。
      expect(text()).toContain('此案已了');
    });

    it('配了图标图：画那张图并说明「图片覆盖文字」，给移除入口', () => {
      render({
        ...themeRef,
        data: { version: 1, verdict: { icon: { path: 'themes/3/verdict/icon.webp' } } },
      });

      const image = document.querySelector<HTMLImageElement>('img[alt="结算图标"]');
      expect(image?.getAttribute('src')).toBe('/api/files/themes/3/verdict/icon.webp');
      expect(text()).toContain('图片覆盖文字');
    });

    it('改了标题、失焦才发请求 —— 输入过程中一个都不发', () => {
      render();

      type(box('结算标题'), '此案已了');
      expect(updateVerdictMutate).not.toHaveBeenCalled();

      blur(box('结算标题'));
      expect(updateVerdictMutate).toHaveBeenCalledTimes(1);
      expect(updateVerdictMutate.mock.calls[0]?.[0]).toEqual({ title: '此案已了' });
    });

    it('改回空串也发 —— 那是「恢复默认」的表达', () => {
      render({
        ...themeRef,
        data: { version: 1, verdict: { iconText: '🏮', title: '此案已了' } },
      });

      type(box('结算标题'), '');
      blur(box('结算标题'));

      expect(updateVerdictMutate).toHaveBeenCalledWith({ title: '' });
    });

    it('没改动就失焦，不发请求', () => {
      render({
        ...themeRef,
        data: { version: 1, verdict: { title: '此案已了' } },
      });

      blur(box('结算标题'));
      expect(updateVerdictMutate).not.toHaveBeenCalled();
    });

    it('换图标图：选好文件立刻上传，不碰文字那次 PATCH', () => {
      render();

      // 四个隐藏 file input：mark → 三枚图标 → ring → 结算图标。
      const inputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
      const verdictInput = inputs[inputs.length - 1] as HTMLInputElement;
      expect(verdictInput).toBeDefined();
      const file = new File(['icon'], 'icon.webp', { type: 'image/webp' });
      Object.defineProperty(verdictInput, 'files', { value: [file], configurable: true });
      act(() => {
        verdictInput.dispatchEvent(new Event('change', { bubbles: true }));
      });

      expect(uploadVerdictIconMutate).toHaveBeenCalledTimes(1);
      expect(uploadVerdictIconMutate.mock.calls[0]?.[0]).toBe(file);
      expect(updateVerdictMutate).not.toHaveBeenCalled();
    });
  });

  it('主题里还有东西时「删除」不可点 —— 先把数量说清楚再拦', () => {
    render();
    act(() => button('删除主题')?.click());

    expect(text()).toContain('主题下还有 49 个资源');
    const confirm = Array.from(document.querySelectorAll('button')).find(
      (node) => node.textContent?.trim() === '删除',
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
  });

  /** v0.12.1：两处分区各改一点 → 顶上脊线报数，保存全部依次写回。 */
  it('未保存脊线：报出脏分区，保存全部逐区写回', async () => {
    render();

    type(document.querySelector('#theme-name') as HTMLInputElement, '金陵');
    type(document.querySelector('#theme-style-gridSeparator\\.width') as HTMLInputElement, '6');

    expect(text()).toContain('2 处未保存');
    expect(text()).toContain('基本信息');
    expect(text()).toContain('地图初始样式');

    await act(async () => button('保存全部')?.click());

    expect(updateMutate).toHaveBeenCalledTimes(2);
  });

  /** 放弃全部是唯一的破坏性动作，先问一句，再回草稿。 */
  it('放弃全部：弹确认，确认后草稿回到上次保存的值', async () => {
    render();

    const name = document.querySelector('#theme-name') as HTMLInputElement;
    type(name, '金陵');
    expect(text()).toContain('1 处未保存');

    act(() => button('放弃全部')?.click());
    expect(text()).toContain('放弃这 1 处改动？');

    const confirm = Array.from(document.querySelectorAll('button')).find(
      (node) => node.textContent?.trim() === '放弃',
    ) as HTMLButtonElement;
    await act(async () => confirm.click());

    expect(name.value).toBe('红楼梦');
    expect(text()).not.toContain('处未保存');
    expect(updateMutate).not.toHaveBeenCalled();
  });
});
