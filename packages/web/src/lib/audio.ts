/** 游戏列表页的背景音乐（v0.12.0）：`audio/` 里有什么，主题页的下拉就能选什么 —— 与 `lib/fonts.ts` 同一条规矩（构建期扫目录、文件名就是标识）。 与字体不同的是**这份目录不进 git**：音频几十 MB，版权也未必跟着仓库走。本地开发把文件丢进 `packages/web/audio/` 即可；打包播放器时 `scripts/bundleAssets.mjs` 会把主题选中的那一首塞进包的 `audio/`。 认 `mp3` / `ogg` / `m4a` / `wav`，但**优先 mp3**：Safari / iOS 不支持 Ogg Vorbis。 */

export interface BundledAudioFile {
  /** 文件名（含扩展名）—— 主题数据里存的就是它。 */
  file: string;
  /** 哈希后的 URL，直接喂 `<audio src>`。 */
  url: string;
}

/** `eager` + `?url`：构建时确定清单；因此新丢进目录的文件要重新构建（dev 下 Vite 会自己重扫）才出现。 */
const AUDIO_URLS = import.meta.glob('../../audio/*.{mp3,ogg,m4a,wav}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function buildFiles(files: Record<string, string>): BundledAudioFile[] {
  return Object.entries(files)
    .map(([path, url]) => ({ file: path.split('/').pop() ?? path, url }))
    .sort((a, b) => a.file.localeCompare(b.file, 'zh-Hans-CN'));
}

export const BUNDLED_AUDIO_FILES: BundledAudioFile[] = buildFiles(AUDIO_URLS);

/** 主题页下拉里的候选：文件名，按名字排序。空数组 = 这个构建里一首都没有。 */
export function audioFileOptions(): string[] {
  return BUNDLED_AUDIO_FILES.map((item) => item.file);
}

/** 主题里存的文件名 → 能喂 `<audio>` 的地址。没配 / 这个构建里没有这首歌时给 `null` —— 调用方据此**不画**那颗按钮，而不是画一颗点了没声的。 */
export function audioUrlOf(file: string | null | undefined): string | null {
  if (!file) return null;
  return BUNDLED_AUDIO_FILES.find((item) => item.file === file)?.url ?? null;
}
