# 旁白 SideLyric · 我的 AI 我来定

[下载成片（1080p MP4）](https://github.com/AFNW7/BiliSideLyric/releases/download/v1.1.1/SideLyric-Promo-V3.mp4) · [下载中文字幕（SRT）](https://github.com/AFNW7/BiliSideLyric/releases/download/v1.1.1/SideLyric-Promo-V3.srt) · [查看时间轴](timeline.json)

V3 加长版使用 VibeMotion 和 Remotion 4.0.438。成片 48 秒、1440 帧、1920 × 1080、30 fps，H.264 与 48 kHz 立体声 AAC。MP4 自带中文对白，单独的 captions.srt 可用于无障碍字幕或再剪辑。

## 镜头

| 成片时间 | 画面 |
| --- | --- |
| 0–13 秒 | Momo 跳跃课里漏听一句，回拖找不到，再从旁白侧边读到上一句。 |
| 13–16 秒 | 打开 AI 侧栏，从默认总结引出「我还想看易错点」。 |
| 16–22 秒 | 保留 DeepSeek，新增 OpenAI 配置。输入模型 ID、服务地址与密钥，测试连接后保存。 |
| 22–29 秒 | 填写按钮名称「动作拆解」，写入两行提示词，添加指令。 |
| 29–33 秒 | 切换模型，点击新按钮，插件自动附上当前字幕和预设提示词。 |
| 33–37.5 秒 | 示例回答显示三个动作、三个时间戳和对应易错提醒。 |
| 37.5–44 秒 | 开启自动保存后生成 Markdown，点击笔记中的 00:00:12 回看起跳动作。 |
| 44–48 秒 | 品牌及 GitHub 下载地址。 |

课程时间、成片时间独立。AI 设置和侧栏截自 [旁白 v1.1.1](https://github.com/AFNW7/BiliSideLyric/tree/v1.1.1)。分镜通过真实界面的局部特写、遮罩和动画指针压缩演示时间。题目、字幕、模型测试返回及回答是示例。默认 DeepSeek 和 OpenAI 名称用于说明多配置，不保证某个模型对每个账号可用。

## 录制验证

录制脚本用独立临时 Edge 环境，配置占位密钥，模型调用由 Playwright 本地模拟。验证选中的模型 ID、一次测试和一次自定义请求、十句字幕各出现一次、完整预设提示词、Markdown 写入及时间戳跳转。笔记落在测试浏览器私有目录中。实际使用需自行配置兼容接口及密钥，可能产生费用。自动保存需要用户开启并授权目录。字幕需要视频提供或自行导入。

Momo 角色和物理由用户本机 VibeMotion 工程的 motion/disney-momo 提供。课程示例、转场、配乐及动作音效专为此片制作。角色声使用 [bibibobo](https://github.com/hakihakii/bibibobo/tree/3ac39a2299f84e41432ee8a2f52c174b7a7dfe67) 的原版 fish 大肥鱼，作者 hakihakii (Lumoswitch)，保留 MIT 许可。对白由画内中文呈现。

## 再制作

Windows 本机需要 Node.js 20+、Python 3、Pillow、NumPy、imageio-ffmpeg、微软雅黑、安装好依赖的 VibeMotion 工程。采集需要 Edge 和 Playwright。可设置 VIBEMOTION_ROOT 为工程根目录，SIDELYRIC_PLAYWRIGHT_PATH 为 Playwright 包目录。

在旁白仓库根目录执行。V3 独立于原 28 秒版。

```powershell
node promo/v3/build.mjs check
node promo/v3/build.mjs preview 504 552 620 735 813 940 1090
node promo/v3/build.mjs studio
node promo/v3/build.mjs render
node promo/v3/build.mjs all
```

- check 校验素材、时间轴、ESLint 及合成。preview 将指定帧写入 promo/.render/v3。studio 可逐帧预览和试听，关闭后再运行下一条。
- render 复用已采集的界面，生成封面、音频、视频、字幕与 15 格分镜。all 会先重新采集，笔记文件名含新的会话编号。两者会覆盖同名的 V3 导出。修改提示词和字幕后请用 all。
- 修改 promo/v3/timeline.json 中的台词、课程字幕、按钮提示词和回复。时间单位为帧，区间右开。场景的设计字、表单遮罩和交互时刻在 motion 的 JSX 中。修改时长后还需同步更新 sound.mjs 和 verify.py。
- VibeMotion 的独立入口是 motion/sidelyric-v3/entry.jsx，合成 ID 为 SideLyricAI 和 SideLyricAICover。导出到 OutPut/SideLyric-Promo-V3。source 内有本次实际用到的源码及 UI 采集快照，asset-manifest.json 记录来源及校验值。
- verify.py 复用无声视频流封装原始混音，完整解码已交付的 MP4，校验时长、峰值和各段配音对齐，从成片截取 storyboard.png。检查结果见 verification.json。
