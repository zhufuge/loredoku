import { describe, expect, it } from 'vitest';
import { BUNDLED_AUDIO_FILES, audioFileOptions, audioUrlOf } from './audio';

/** v0.12.0：主题页的下拉与列表页的播放按钮都靠这一层把「文件名」翻译成地址。 目录里有什么是构建期的事（而且 `audio/` 不进 git，CI 里可能一首都没有）， 所以这里断言的**不是**目录内容，而是解析规则：没配 / 配了但本构建没有，都必须得到 `null`（按钮据此不画）。 */

describe('audioFileOptions', () => {
  it('列出的是文件名，不是路径', () => {
    for (const file of audioFileOptions()) {
      expect(file).not.toContain('/');
      expect(file).toMatch(/\.(mp3|ogg|m4a|wav)$/i);
    }
  });

  it('按名字排序', () => {
    const files = audioFileOptions();
    expect([...files].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))).toEqual(files);
  });
});

describe('audioUrlOf', () => {
  it('没配音乐时给 null', () => {
    expect(audioUrlOf(null)).toBeNull();
    expect(audioUrlOf(undefined)).toBeNull();
    expect(audioUrlOf('')).toBeNull();
  });

  it('这个构建里没有这首歌时给 null（主题搬走或文件没带过来）', () => {
    expect(audioUrlOf('there-is-no-such-song.mp3')).toBeNull();
  });

  it('目录里的每一首都能翻译成地址', () => {
    for (const item of BUNDLED_AUDIO_FILES) {
      expect(audioUrlOf(item.file)).toBe(item.url);
    }
  });
});
