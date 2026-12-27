# 旁白 SideLyric · 刚才那句呢？

V2 横屏宣传片使用 VibeMotion 的 Remotion 4.0.438 工程制作。成片为 1920 × 1080、30 fps、28 秒、840 帧，视频编码 H.264，音频为 48 kHz 双声道 AAC。成片已包含中文对白。单独的 captions.srt 适合无障碍字幕或再剪辑。

## 内容和素材

用一段 Momo 跳跃课讲同一个困扰。观众先在普通单行字幕下反复回拖，再从旁白的侧边字幕读到「起跳前，先下蹲蓄力」。点击「总结流程」后，笔记里的 00:00:12 带观众回到起跳前。影片时间与示例课程的播放时间各自独立。

- [旁白 v1.1.1](https://github.com/AFNW7/BiliSideLyric/tree/v1.1.1) 提供原版图标、字幕 Renderer、工具条和 AI 侧栏。画面用原始界面截图做平移、放大、遮罩及标注。课程进度条、指针和文件夹为讲解动效。
- Momo 的角色、动作和月夜场景来自本机 VibeMotion 工程的 motion/disney-momo。镜头按帧采样角色、星空和落地尘土，移除原动画测试标题。课程、字幕与 AI 回复是为宣传片编写的示例。没有使用第三方视频片段。
- capture.mjs 在独立临时 Edge 配置中使用本地播放器页面、模拟模型接口和浏览器私有目录，验证真实的总结操作、Markdown 内容与跳转。界面展示的模型名称来自默认配置。未向在线模型发送材料。实际 AI 需要自行配置，可能产生费用，自动保存需选目录并开启。字幕需要视频提供或自行导入。
- [bibibobo](https://github.com/hakihakii/bibibobo/tree/3ac39a2299f84e41432ee8a2f52c174b7a7dfe67) 作者 hakihakii (Lumoswitch)，MIT 许可。使用原版 fish 大肥鱼角色音。保留音高和发音速度，按动作安排停顿。对白通过画内文字表达。sound.mjs 同时合成原创配乐、点击、跳跃和保存音效。

## 本机再制作

在旁白扩展仓库根目录运行。Windows 需要 Node.js 20+、Python 3、Pillow、NumPy、imageio-ffmpeg、微软雅黑和本地 VibeMotion 工程的已安装依赖。完整采集需要 Edge 和 Playwright。若目录变化，可设置 VIBEMOTION_ROOT 指向 VibeMotion 根目录，SIDELYRIC_PLAYWRIGHT_PATH 指向 Playwright 包目录。当前项目可直接使用默认目录。

```powershell
node promo/v2/build.mjs check
node promo/v2/build.mjs preview 63 146 217 282 361 443 590 630 811
node promo/v2/build.mjs studio
node promo/v2/build.mjs render
node promo/v2/build.mjs all
```

- check 校验素材、时间轴、ESLint 和合成入口。preview 将低分辨率预览写到 promo/.render/v2。studio 可逐帧查看或试听，关闭 Studio 后再执行下条命令。
- render 使用已有界面素材，重新制作声音、封面、影片和九格分镜。all 会先重新采集 Edge 界面，生成的笔记文件名包含新的会话编号。两者都写入 VibeMotion/OutPut/SideLyric-Promo-V2。操作前请另存需要保留的 V2 导出版本。
- 修改对白与课程数据用 timeline.json。时间单位是帧，分镜终点不包含在本段。镜头内的动作和设计字在 motion 下各场景中，调整帧界或设计字时也要同步调整对应 JSX。两次拖动的配音在 sound.mjs 内分句。
- 源码以旁白项目的 promo/v2 为准。构建时只拷贝到 VibeMotion 的独立目录 motion/sidelyric-v2 与 public/sidelyric-v2。默认合成、Momo 原作与旧版宣传片保留原样。
- 正片采用原始混音和无损视频流复制封装。verify.py 完整解码、检查音画时长、峰值、九段角色音的波形相关性，直接从成片截取 storyboard.png 并写出 verification.json。
- 成品目录内 source 保存本次镜头、角色源码和实际使用的配音、截图。asset-manifest.json 记录来源与 SHA-256。使用本地素材再次分发时，请保留对应许可说明。
