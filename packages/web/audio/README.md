# web 的音频

放这里的音频会出现在 **主题页 → 基本信息 → 游戏列表音乐** 的下拉里
（`无` 是默认：没选的主题，列表页不画那颗音乐按钮）。清单是构建期扫的
（`src/lib/audio.ts`）。

## 不进 git

音频是几十 MB 级的成品素材，版权也未必跟着仓库走。所以：

- `packages/web/audio/**` 被 `.gitignore` 忽略，只有这份 README 进仓库；
- 本地开发：直接把文件丢进来，dev 下 Vite 会自动重扫；
- 打包播放器：`npm run build:player` 会把**当前主题选中的那一首**从
  `packages/web/audio/` 塞进包的 `audio/` 目录（`scripts/bundleAssets.mjs`）——
  也就是「打主题包时放入」，不必手工拷进 zip。

## 格式

认这几种扩展名：`.mp3` / `.ogg` / `.m4a` / `.wav`。

**优先 mp3**：Safari / iOS 不支持 Ogg Vorbis（实测 Chromium 能播的 `.ogg`，Safari 里
一声不出）。列表页的音乐是循环播放的完整曲子，用 mp3 最省事。

文件名就是下拉里显示的名字，所以起个说得清的名字：`hlm_bgm_list.mp3`。
主题数据里存的是**文件名**（`theme.data.music`），换文件同名覆盖即可，不用改主题。
