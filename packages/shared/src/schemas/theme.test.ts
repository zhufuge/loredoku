import { describe, expect, it } from 'vitest';
import {
  createThemeSchema,
  themeCodeSchema,
  themeDataSchema,
  updateThemeVerdictSchema,
} from './theme';

/** v0.8.0 §18：编码是工作空间地址前缀，除字符集外还要拦**顶层静态路径**（`settings` 等），否则该主题打不开自己的工作台。 */

function codeError(input: string): string | null {
  const parsed = themeCodeSchema.safeParse(input);
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? '');
}

describe('themeCodeSchema（v0.8.0 §18）', () => {
  it('普通编码照常通过', () => {
    expect(codeError('hlm')).toBeNull();
    expect(codeError('hlm-2')).toBeNull();
    expect(codeError('hong_lou_meng')).toBeNull();
  });

  it('顶层静态路径被拦下，并说出被占用的那个词', () => {
    for (const reserved of ['settings', 'play', 'maps', 'assets', 'themes']) {
      const message = codeError(reserved);
      expect(message, reserved).not.toBeNull();
      expect(message).toContain(reserved);
      expect(message).toContain('换一个编码');
    }
  });

  it('只拦整个编码，不拦包含保留词的编码', () => {
    // `maps-old` 不是 `/maps`，两者不冲突。
    expect(codeError('maps-old')).toBeNull();
  });

  it('字符集与长度照旧', () => {
    expect(codeError('Hlm')).not.toBeNull();
    expect(codeError('-hlm')).not.toBeNull();
    expect(codeError('')).not.toBeNull();
  });

  it('创建时同样走这套校验（不是只有单独调用才拦）', () => {
    const parsed = createThemeSchema.safeParse({ code: 'settings', name: '设置' });
    expect(parsed.success).toBe(false);
  });
});

/** `data.accent`：只给界面认人，不进包、不参与渲染；可选，只收 `#RRGGBB`（JSONB 里的脏值没人能改）。 */
describe('themeDataSchema.accent（v0.8.2）', () => {
  it('不写就是没有 —— 没设过色带的主题是合法的', () => {
    const parsed = themeDataSchema.parse({ version: 1 });
    expect(parsed.accent).toBeUndefined();
  });

  it('写就得是 #RRGGBB', () => {
    expect(themeDataSchema.parse({ version: 1, accent: '#B93A32' }).accent).toBe('#B93A32');
    expect(themeDataSchema.safeParse({ version: 1, accent: 'B93A32' }).success).toBe(false);
    expect(themeDataSchema.safeParse({ version: 1, accent: '#f00' }).success).toBe(false);
    expect(themeDataSchema.safeParse({ version: 1, accent: 0xb93a32 }).success).toBe(false);
  });

  it('与缺省风格、调色板并存，互不覆盖', () => {
    const parsed = themeDataSchema.parse({
      version: 1,
      accent: '#326385',
      style: {},
      linkageColors: [{ key: 'red', label: '红', color: '#B93A32' }],
    });
    expect(parsed.accent).toBe('#326385');
    // `style: {}` 按 DEFAULT_MAP_STYLE 补齐 —— 加了 accent 之后这条行为不变。
    expect(parsed.style?.cellSize).toBeDefined();
    expect(parsed.linkageColors).toHaveLength(1);
  });
});

/** v0.8.6 §3：一档 = 数字 + 名字 + 可选颜色。至少一档、档位唯一（否则 `games.difficulty` 指不出档）、≤12 档、颜色只收 `#rrggbb`。 */
describe('themeDataSchema.difficultyLevels（v0.8.6）', () => {
  const tiers = [
    { level: 1, label: '热身' },
    { level: 2, label: '地狱' },
  ];

  it('不写就是内置五档 —— 存量主题原样成立', () => {
    expect(themeDataSchema.parse({ version: 1 }).difficultyLevels).toBeUndefined();
  });

  it('写就原样收下，顺序不变', () => {
    const parsed = themeDataSchema.parse({ version: 1, difficultyLevels: tiers });
    expect(parsed.difficultyLevels).toEqual(tiers);
  });

  it('档位可以带颜色，必须写成 #rrggbb', () => {
    const parsed = themeDataSchema.parse({
      version: 1,
      difficultyLevels: [{ level: 1, label: '热身', color: '#2F5C2D' }],
    });
    expect(parsed.difficultyLevels?.[0]?.color).toBe('#2F5C2D');

    for (const bad of ['red', '#2f5', '2f5c2d', '#2f5c2d80', 'rgb(1,2,3)']) {
      expect(
        themeDataSchema.safeParse({
          version: 1,
          difficultyLevels: [{ level: 1, label: '热身', color: bad }],
        }).success,
        bad,
      ).toBe(false);
    }
  });

  it('档位必须是 1…99 的整数，名字不能空', () => {
    for (const badLevel of [0, -1, 1.5, 100, '1']) {
      expect(
        themeDataSchema.safeParse({
          version: 1,
          difficultyLevels: [{ level: badLevel, label: '热' }],
        }).success,
        String(badLevel),
      ).toBe(false);
    }
    expect(
      themeDataSchema.safeParse({ version: 1, difficultyLevels: [{ level: 1, label: ' ' }] })
        .success,
    ).toBe(false);
  });

  it('空数组被拒，一档都没有不叫分级', () => {
    expect(themeDataSchema.safeParse({ version: 1, difficultyLevels: [] }).success).toBe(false);
  });

  it('档位数字重复被拒，并说出是哪一个', () => {
    const parsed = themeDataSchema.safeParse({
      version: 1,
      difficultyLevels: [...tiers, { level: 1, label: '又一个' }],
    });
    expect(parsed.success).toBe(false);
    expect(parsed.success ? '' : parsed.error.issues[0]?.message).toContain('1');
  });

  it('超过 12 档被拒', () => {
    const many = Array.from({ length: 13 }, (_, index) => ({
      level: index + 1,
      label: `第 ${index + 1} 档`,
    }));
    expect(themeDataSchema.safeParse({ version: 1, difficultyLevels: many }).success).toBe(false);
  });
});

/** v0.8.6 §4；v0.9.5 改名 `forbiddenSymbol → mark`。缺失 / null = 默认 `×`，旧键由 `stripLegacyThemeKeys` 搬过来。 */
describe('themeDataSchema 的标记（v0.8.6 §4 / v0.9.5 更名）', () => {
  it('缺省 / null 与一张上传图都合法', () => {
    expect(themeDataSchema.safeParse({ version: 1 }).success).toBe(true);
    expect(themeDataSchema.safeParse({ version: 1, mark: null }).success).toBe(true);
    const parsed = themeDataSchema.safeParse({
      version: 1,
      mark: { path: 'themes/3/mark/x.webp' },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mark).toEqual({ path: 'themes/3/mark/x.webp' });
    }
  });

  it('路径不能为空、不能往上跳、不能多带键', () => {
    for (const bad of [
      { path: '' },
      { path: '/absolute/x.webp' },
      { path: 'themes/../../etc/passwd' },
      { path: 'themes/3/x.webp', extra: 1 },
    ] as Array<unknown>) {
      expect(
        themeDataSchema.safeParse({ version: 1, mark: bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  /** 旧主题还带着 `forbiddenSymbol`，读进来要落到 `mark`。 */
  it('读得懂旧的 forbiddenSymbol', () => {
    const parsed = themeDataSchema.parse({
      version: 1,
      forbiddenSymbol: { path: 'themes/3/forbidden-symbol/x.webp' },
    });
    expect(parsed.mark).toEqual({ path: 'themes/3/forbidden-symbol/x.webp' });
    expect(parsed).not.toHaveProperty('forbiddenSymbol');
  });
});

/** 那一圈：计时环与校验圈共用一个键；旧来路 `pressRing` / `checkStyle.ring` 都要能读，新形状是 `ring: { image: { path } }`。 */
describe('themeDataSchema.ring（v0.9.5 合并）', () => {
  it('缺省是 undefined；null 与 { image: { path } } 都收', () => {
    expect(themeDataSchema.parse({ version: 1 }).ring).toBeUndefined();
    expect(themeDataSchema.parse({ version: 1, ring: null }).ring).toBeNull();
    expect(
      themeDataSchema.parse({ version: 1, ring: { image: { path: 'themes/1/ring/a.webp' } } }).ring,
    ).toEqual({ image: { path: 'themes/1/ring/a.webp' } });
  });

  it('旧的 pressRing 搬到 ring.image', () => {
    expect(
      themeDataSchema.parse({ version: 1, pressRing: { path: 'themes/1/press-ring/a.webp' } }).ring,
    ).toEqual({ image: { path: 'themes/1/press-ring/a.webp' } });
  });

  it('旧的 checkStyle.ring 搬到 ring.image，且 checkStyle 只剩两档颜色', () => {
    const parsed = themeDataSchema.parse({
      version: 1,
      checkStyle: {
        passColor: '#123456',
        failColor: '#654321',
        ring: { path: 'themes/1/check-ring/a.webp' },
      },
    });
    expect(parsed.ring).toEqual({ image: { path: 'themes/1/check-ring/a.webp' } });
    expect(parsed.checkStyle).toEqual({ passColor: '#123456', failColor: '#654321' });
  });

  /** 两条旧来路同时存在时，`pressRing` 优先（它是先有的那个）。 */
  it('pressRing 与 checkStyle.ring 同时存在时取 pressRing', () => {
    const parsed = themeDataSchema.parse({
      version: 1,
      pressRing: { path: 'themes/1/press-ring/a.webp' },
      checkStyle: { ring: { path: 'themes/1/check-ring/b.webp' } },
    });
    expect(parsed.ring).toEqual({ image: { path: 'themes/1/press-ring/a.webp' } });
  });

  it('路径不能往上跳，形状必须只有 image.path', () => {
    expect(
      themeDataSchema.safeParse({ version: 1, ring: { image: { path: '../etc/passwd' } } }).success,
    ).toBe(false);
    expect(
      themeDataSchema.safeParse({ version: 1, ring: { image: { path: 'themes/1/a.webp', x: 1 } } })
        .success,
    ).toBe(false);
  });
});

/**
 * v0.9.3 §3；v0.9.5 起只剩两档颜色（圈图并进 `ring`）。两个颜色带 `.default()`。
 */
describe('themeDataSchema.checkStyle（v0.9.3 / v0.9.5 收敛为颜色）', () => {
  it('缺省是 undefined；给空对象也会补齐两档颜色', () => {
    expect(themeDataSchema.parse({ version: 1 }).checkStyle).toBeUndefined();
    expect(themeDataSchema.parse({ version: 1, checkStyle: null }).checkStyle).toBeNull();
    expect(themeDataSchema.parse({ version: 1, checkStyle: {} }).checkStyle).toEqual({
      passColor: '#16A34A',
      failColor: '#DC2626',
    });
  });

  it('配了颜色就原样收下', () => {
    expect(
      themeDataSchema.parse({
        version: 1,
        checkStyle: { passColor: '#123456', failColor: '#654321' },
      }).checkStyle,
    ).toEqual({ passColor: '#123456', failColor: '#654321' });
  });

  it('颜色必须是 #RRGGBB，多出来的键一律拒', () => {
    expect(
      themeDataSchema.safeParse({ version: 1, checkStyle: { passColor: 'green' } }).success,
    ).toBe(false);
    expect(
      themeDataSchema.safeParse({ version: 1, checkStyle: { passColor: '#123456', x: 1 } }).success,
    ).toBe(false);
  });
});

/** v0.9.3 §3；v0.9.5 起只剩两档颜色（圈图并进 `ring`），两色都带 `.default()`。 */
describe('themeDataSchema.checkStyle（v0.9.3）', () => {
  it('缺省是 undefined；给空对象也会补齐两档颜色', () => {
    expect(themeDataSchema.parse({ version: 1 }).checkStyle).toBeUndefined();
    expect(themeDataSchema.parse({ version: 1, checkStyle: null }).checkStyle).toBeNull();
    expect(themeDataSchema.parse({ version: 1, checkStyle: {} }).checkStyle).toEqual({
      passColor: '#16A34A',
      failColor: '#DC2626',
    });
  });

  it('颜色必须是 #RRGGBB，多出来的键一律拒', () => {
    expect(
      themeDataSchema.safeParse({ version: 1, checkStyle: { passColor: 'green' } }).success,
    ).toBe(false);
    expect(
      themeDataSchema.safeParse({ version: 1, checkStyle: { passColor: '#123456', x: 1 } }).success,
    ).toBe(false);
  });
});

/** 结算卡的图标与标题：可整块不写、文字有上限、多出的键一律拒 —— `data` 是 JSONB，写进去的脏值没人能改回来。 */
describe('themeDataSchema.verdict（v0.11.3）', () => {
  it('不写就是没有 —— 老主题原样合法', () => {
    expect(themeDataSchema.parse({ version: 1 }).verdict).toBeUndefined();
    expect(themeDataSchema.parse({ version: 1, verdict: null }).verdict).toBeNull();
  });

  it('图标文字与标题都能单独填', () => {
    expect(themeDataSchema.parse({ version: 1, verdict: { iconText: '🏮' } }).verdict).toEqual({
      iconText: '🏮',
    });
    expect(themeDataSchema.parse({ version: 1, verdict: { title: '此案已了' } }).verdict).toEqual({
      title: '此案已了',
    });
  });

  it('图标可以是一张上传的图', () => {
    expect(
      themeDataSchema.parse({ version: 1, verdict: { icon: { path: 'themes/2/verdict/a.webp' } } })
        .verdict,
    ).toEqual({ icon: { path: 'themes/2/verdict/a.webp' } });
  });

  it('文字两头的空白被削掉', () => {
    expect(
      themeDataSchema.parse({ version: 1, verdict: { title: '  此案已了  ' } }).verdict?.title,
    ).toBe('此案已了');
  });

  it('长度有上限，多出来的键一律拒', () => {
    expect(
      themeDataSchema.safeParse({ version: 1, verdict: { title: '字'.repeat(25) } }).success,
    ).toBe(false);
    expect(
      themeDataSchema.safeParse({ version: 1, verdict: { iconText: '字'.repeat(25) } }).success,
    ).toBe(false);
    expect(themeDataSchema.safeParse({ version: 1, verdict: { x: 1 } }).success).toBe(false);
  });
});

/** 列表页那两行字：非空文案必须含 `{n}`，否则那句话失去关数；空串 = 用内置那句。 */
describe('themeDataSchema.gameList（v0.11.6）', () => {
  it('不写就是没有 —— 老主题原样合法', () => {
    expect(themeDataSchema.parse({ version: 1 }).gameList).toBeUndefined();
    expect(themeDataSchema.parse({ version: 1, gameList: null }).gameList).toBeNull();
  });

  it('两句都能单独填，{n} 留着', () => {
    expect(
      themeDataSchema.parse({ version: 1, gameList: { playable: '共 {n} 回' } }).gameList,
    ).toEqual({ playable: '共 {n} 回' });
    expect(
      themeDataSchema.parse({ version: 1, gameList: { passed: '已了 {n} 桩' } }).gameList,
    ).toEqual({ passed: '已了 {n} 桩' });
  });

  it('空串 = 用内置那句', () => {
    expect(
      themeDataSchema.parse({ version: 1, gameList: { playable: '', passed: '' } }).gameList,
    ).toEqual({ playable: '', passed: '' });
  });

  it('非空文案少了 {n} 就拒 —— 那句话会失去关数', () => {
    expect(
      themeDataSchema.safeParse({ version: 1, gameList: { playable: '共若干回' } }).success,
    ).toBe(false);
    expect(
      themeDataSchema.safeParse({ version: 1, gameList: { passed: '已全部了结' } }).success,
    ).toBe(false);
  });

  it('文字两头的空白被削掉，长度有上限，多出来的键一律拒', () => {
    expect(
      themeDataSchema.parse({ version: 1, gameList: { playable: '  共 {n} 回  ' } }).gameList
        ?.playable,
    ).toBe('共 {n} 回');
    expect(
      themeDataSchema.safeParse({ version: 1, gameList: { playable: `${'{n}'}${'字'.repeat(24)}` } })
        .success,
    ).toBe(false);
    expect(themeDataSchema.safeParse({ version: 1, gameList: { total: '{n} 关' } }).success).toBe(
      false,
    );
  });
});

/** v0.12.0：列表页背景音乐只记文件名（文件住 `packages/web/media/audio/`，不进 git）。 不写 = 这个主题没有音乐，列表页不画那颗按钮。 */
describe('themeDataSchema.music（v0.12.0）', () => {
  it('不写就是没有，老主题原样合法', () => {
    expect(themeDataSchema.parse({ version: 1 }).music).toBeUndefined();
  });

  it('收文件名，四种能播的扩展名都认', () => {
    for (const file of ['hlm_bgm_list.mp3', 'a.ogg', 'b.m4a', 'c.wav', 'D.MP3']) {
      expect(themeDataSchema.parse({ version: 1, music: file }).music).toBe(file);
    }
  });

  it('两头的空白削掉', () => {
    expect(themeDataSchema.parse({ version: 1, music: '  hlm.mp3 ' }).music).toBe('hlm.mp3');
  });

  it('不收路径、也不收不是音频的文件名 —— 那会让主题指向包外或被当成别的东西', () => {
    for (const bad of ['audio/hlm.mp3', '..\\hlm.mp3', 'C:\\music\\a.mp3', 'hlm.png', 'hlm', '']) {
      expect(themeDataSchema.safeParse({ version: 1, music: bad }).success).toBe(false);
    }
  });
});

/**
 * 改文字走单独的 PATCH（与换图分开），至少要给一项 —— 空补丁不该发出请求。
 */
describe('updateThemeVerdictSchema（v0.11.3）', () => {
  it('给一项就通过', () => {
    expect(updateThemeVerdictSchema.safeParse({ title: '此案已了' }).success).toBe(true);
    expect(updateThemeVerdictSchema.safeParse({ iconText: '🏮' }).success).toBe(true);
  });

  it('什么都不给要报错', () => {
    expect(updateThemeVerdictSchema.safeParse({}).success).toBe(false);
  });

  it('空串是合法值 —— 那是「改回默认」的表达', () => {
    expect(updateThemeVerdictSchema.safeParse({ title: '' }).success).toBe(true);
  });

  it('多出来的键一律拒', () => {
    expect(updateThemeVerdictSchema.safeParse({ title: '此案已了', x: 1 }).success).toBe(false);
  });
});
