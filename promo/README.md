# 旁白 SideLyric 宣传片

| 版本 | 内容 | 文件 |
| --- | --- | --- |
| V3《我的 AI 我来定》· 48 秒 | 自选模型、自定义按钮和提示词、保存笔记与时间戳回看 | [下载 MP4](https://github.com/AFNW7/BiliSideLyric/releases/download/v1.1.1/SideLyric-Promo-V3.mp4) · [中文字幕](v3/captions.srt) · [制作说明](v3/README.md) |
| V2《刚才那句呢？》· 28 秒 | 从播放时漏听一句，到生成三步教学笔记 | [中文字幕](v2/captions.srt) · [制作说明](v2/README.md) |
| 初版 · 28 秒 | 字幕同步、位置与对齐 | [下载 MP4](https://github.com/AFNW7/BiliSideLyric/releases/download/v1.0.3/SideLyric-promo-fish-28s-1080p.mp4) · [中文字幕](captions.srt) |

V2 和 V3 需要另备 VibeMotion 工程及其中的 Momo 动画素材。下方的本地 HTML 预览和导出步骤适用于初版。

## 初版宣传片

一支 28 秒、1920×1080、24 fps 的产品宣传片，使用 bibibobo「大肥鱼」fish 声线和同步中文字幕。以黑底、紫色标题、黄色提示与产品原有薄荷绿组成视觉语言。缩短开场和铺垫，八段分镜依次展示歌词高亮、时间同步的长句滑动、回退五秒、位置与文字对齐、外观设置，以及安装入口。

![宣传片画面](poster.jpg)

### 观看

- 成片：`output/SideLyric-promo-fish-28s-1080p.mp4`。
- 在线下载：[大肥鱼配音 · 28 秒 · 1080p MP4](https://github.com/AFNW7/BiliSideLyric/releases/download/v1.0.3/SideLyric-promo-fish-28s-1080p.mp4)。
- 本地交互分镜：在项目根目录运行 `npm run demo`，访问 `http://127.0.0.1:4173/promo/index.html`。
- `Space` 播放 / 暂停，左右方向键跳转分镜，拖动底部进度条精确查看任意时刻。
- HTML 分镜预览静音，配音和配乐请播放 MP4。

### 素材与真实性

播放器中的字幕使用扩展本身的 `Renderer`，横向进度与示例视频时间绑定。山水图形复用项目内原创 SVG；演示不包含第三方视频、音乐或 B 站账号数据。示例字幕用于展示交互，不能代表任意视频都能获取 AI 字幕。

音乐由 `audio.py` 本地合成，速度为 116 BPM。配音使用 [hakihakii/bibibobo](https://github.com/hakihakii/bibibobo) 的原始 `fish` 预设（大肥鱼），保留默认语速与音高，仅缩短句间停顿。它是随文字生成的「哔哔啵啵」角色音，内容通过画内字幕表达，不使用 Windows 中文语音。成片另提供 `captions.srt`。生成过程无需访问字体、图库或语音服务。

`vendor/bibibobo/bibibobo.js` 原样取自上游提交 [`3ac39a2299f84e41432ee8a2f52c174b7a7dfe67`](https://github.com/hakihakii/bibibobo/tree/3ac39a2299f84e41432ee8a2f52c174b7a7dfe67)，作者 hakihakii (Lumoswitch)，采用 MIT 协议，完整版权声明保留在 [vendor/bibibobo/LICENSE](vendor/bibibobo/LICENSE)。该库仅用于宣传片制作，不进入扩展运行包。

### 重新导出

需要 Node.js 20+、Playwright、本机 Edge，以及 Python 的 `numpy` 和 `imageio-ffmpeg`。这些仅为视频制作工具，扩展运行不需要它们。

```powershell
node promo/narration.mjs
python promo/audio.py
node promo/export.mjs --stills
node promo/export.mjs
```

已有 Playwright 包可通过 `SIDELYRIC_PLAYWRIGHT_PATH` 指定绝对路径；FFmpeg 可由 `SIDELYRIC_FFMPEG_PATH` 指定。使用其他本地预览地址时设置 `SIDELYRIC_PREVIEW_URL`。

`storyboard.json` 保存分镜时间和旁白，`promo.js` 用统一时间轴驱动画面，`export.mjs` 逐帧渲染并压制 H.264 / AAC MP4。`output/` 中的音频、预览和成片是可再生成产物，已加入 `.gitignore`；分镜、代码、字幕和封面会上传到仓库。
