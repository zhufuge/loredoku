/** v0.9.0（docs/v0.9.0.md §8）：把主题资源包烤进播放器产物的 vite 插件 —— build 时 emitFile，dev 时用中间件，
 *  两种模式 URL 形状一致（不会 dev 能跑、build 404）；v0.11.1 起 `closeBundle` 再按路由落真 `index.html`（staticPages.mjs）。 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBundle } from './readBundle.mjs';
import { playerPages, withTitle } from './staticPages.mjs';

/** 2026-11-09 补（docs/v0.9.0.md §14）：「包在哪」的解析已经收进 `scripts/playerEnv.mjs`（`--bundle > 环境变量 > .env`），由 `vite.player.config.ts` 算好之后当参数传进来。这个文件只管**拿到包之后**怎么烤 / 怎么递。 */

const MIME = new Map([
  ['.json', 'application/json; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.svg', 'image/svg+xml'],
  ['.woff2', 'font/woff2'],
  ['.woff', 'font/woff'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
  ['.m4a', 'audio/mp4'],
  ['.wav', 'audio/wav'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

/** 列表页背景音乐（v0.12.0）：音频**不进 git、也不在导出的 zip 里**，打播放器时从仓库这份目录补进包。 */
const LOCAL_AUDIO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'audio');

function mimeOf(relPath) {
  const dot = relPath.lastIndexOf('.');
  return (dot >= 0 ? MIME.get(relPath.slice(dot).toLowerCase()) : null) ?? 'application/octet-stream';
}

export function bundleAssets(bundlePath) {
  let loaded = null;

  /**
   * 背景音乐（v0.12.0）：manifest 里写的是 `audio/<文件名>`，文件从 `packages/web/audio/` 补进包 ——
   * build 的 `generateBundle` 与 dev 的中间件都只认 `files`，所以补在这里、两边一起生效。
   * 包里已经有就不覆盖（手工塞过音频的包照用）。
   */
  const injectMusic = (bundle) => {
    const rel = bundle.manifest.theme?.music;
    if (!rel || bundle.files.has(rel)) return;
    const from = path.join(LOCAL_AUDIO_DIR, path.basename(rel));
    if (!existsSync(from)) {
      throw new Error(
        `主题「${bundle.code}」配了背景音乐 ${rel}，但 ${from} 不存在 —— 把音频放进 packages/web/audio/。`,
      );
    }
    bundle.files.set(rel, readFileSync(from));
  };

  /** 真正要用包的时候才读；`vite preview` 全程用不到（包已在 dist 里）。 */
  const load = () => {
    if (!bundlePath) {
      throw new Error(
        '没有指定主题资源包：在仓库根 .env 里写 LOREDOKU_BUNDLE=<路径>，或用 --bundle=<路径> 临时覆盖。',
      );
    }
    if (!loaded) {
      loaded = readBundle(bundlePath);
      injectMusic(loaded);
    }
    return loaded;
  };

  /** `config` 钩子跑在 preview 里，所以它不能因为「没有包」而炸。 */
  const peek = () => (bundlePath ? load() : null);

  let outDir = null;

  return {
    name: 'loredoku:bundle-assets',

    /** 主题编码要在**模块求值之前**就位（`bundleCode.ts` 顶层读它），所以放在 `config` 钩子里 `define` —— 放 `generateBundle` 就晚了。 */
    config() {
      const bundle = peek();
      return {
        define: {
          __PLAYER_BUNDLE_CODE__: JSON.stringify(bundle?.code ?? ''),
        },
      };
    },

    buildStart() {
      const { code, manifest } = load();
      this.info(
        `资源包：${code}（${manifest.theme.name}）· ${manifest.games.length} 关 · 导出于 ${manifest.exportedAt}`,
      );
    },

    generateBundle() {
      const { code, files } = load();
      for (const [relPath, data] of files) {
        this.emitFile({ type: 'asset', fileName: `${code}/${relPath}`, source: data });
      }
    },

    configResolved(config) {
      outDir = config.build.outDir;
    },

    /** Vite 按源文件名输出入口 HTML（`player.html`），而静态服务器只认 `index.html` —— 改名，避免与工坊入口同名打架。
     *  改名后用它当模板，按路由给每个地址落一份真 `index.html`（v0.11.1）。 */
    closeBundle() {
      if (!outDir) return;
      const from = path.join(outDir, 'player.html');
      const to = path.join(outDir, 'index.html');
      if (existsSync(from)) renameSync(from, to);
      if (!existsSync(to)) return;

      // `vite preview` 服务的是已经摊过页的旧产物，那时没有包路径（`peek()` 返回 null）。
      // 已有的页面就留着，不因为「这次没包」把它们清掉。
      const bundle = peek();
      if (!bundle) return;

      const { code, manifest } = bundle;
      const template = readFileSync(to, 'utf8');
      const pages = playerPages({
        code,
        themeName: manifest.theme.name,
        games: manifest.games,
      });
      for (const page of pages) {
        const dir = path.join(outDir, page.dir);
        mkdirSync(dir, { recursive: true });
        writeFileSync(path.join(dir, 'index.html'), withTitle(template, page.title));
      }
      this.info(`静态页：${pages.length} 个（1 个列表页 + ${pages.length - 1} 个关卡页）`);
    },

    configureServer(server) {
      const { code, files } = load();
      const base = server.config.base;
      const prefix = `${base}${code}/`;
      const pageUrl = `${base}player.html`;

      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith(base)) return next();

        // ① 包文件：`/loredoku/hlm/manifest.json` 这类，直接从内存里递。
        if (url.startsWith(prefix)) {
          const relPath = decodeURIComponent(url.slice(prefix.length));
          const data = files.get(relPath);
          if (data) {
            res.setHeader('Content-Type', mimeOf(relPath));
            res.setHeader('Cache-Control', 'no-store');
            res.end(data);
            return undefined;
          }
          /** 不是包文件就继续往下走 —— **别直接 `next()`**。 `/loredoku/hlm/play` 也以 `/loredoku/hlm/` 开头，如果这里一走了之， 它会落到 vite 的 SPA fallback，拿到**工坊**的 `index.html` （实测：dev 里进关卡页会渲染成工坊的「正在加载工作台…」， 还会顺手打出十个 `/api` 请求）。包文件与页面路由只能靠「文件在不在」区分。 */
        }

        // ② 页面请求：没有扩展名、也不要 `/@vite/` `/src/` 这类，就当成路由。
        const looksLikePage =
          !/\.[a-z0-9]+$/i.test(url) && !url.startsWith(`${base}@`) && !url.includes('/src/');
        if (looksLikePage) {
          req.url = pageUrl;
        }
        return next();
      });
    },
  };
}
