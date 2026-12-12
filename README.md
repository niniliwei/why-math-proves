# 为什么数学家总在证明？——星穹手稿 · 交互式数学演说剧场

面向初中生（从八年级上册「定义与命题」中的基本事实与费马大定理切入）的 **7 幕 22 节拍** 交互式数学演说网站。通过中文语音旁白、动态几何图示与 6 个可亲手探索的数学实验，回答一个贯穿课堂与数学史的问题：**为什么数学家从不满足于“试了很多次都对”，而一定要给出证明？**

- **在线体验（GitHub Pages）**：<https://niniliwei.github.io/why-math-proves/>

## 核心特性

- **7 幕 22 节拍自动演说**：支持自动播放、自由切幕与切拍、`0.85× / 1.0× / 1.25×` 原地倍速切换、静音开关与纯净观影模式。
- **声画同步中文旁白**：内置 22 段配音（`public/audio/*.mp3`）与时长清单（`public/audio/manifest.json`），支持内存 Blob 预取缓存；关闭声音或离线回退时自动按阅读时长平滑推进。
- **6 个交互式数学实验**：在剧场探索停顿点即时动手实验，全部七幕观看完毕后可通过「探索护照 / 自由实验室」反复体验并收集 6 枚印章。
- **真实数学内核与单元测试**：使用 `BigInt` 验证费马大定理假解、莫泽圆分割精确公式、12 节绳索直角判定、三角形内角和公理积木与无限变形测试、球面三角形与 3D 八分仪拆解投影、有限域椭圆曲线验证，配套 18 项 Vitest 单元测试。
- **零重型依赖与响应式适配**：基于 React + TypeScript + Vite 构建，采用纯 SVG 与轻量 3D 投影计算，适配桌面与平板横竖屏，支持相对路径（`base: './'`）子路径静态托管。

## 七幕剧情与实验一览

| 幕次 | 主题 | 互动实验 / 印章 |
| --- | --- | --- |
| `00` 序幕 | 那道写在书页空白处的三百五十余年之问 | **费马验算台**：切换指数 `n` 并拆穿 `3987¹² + 4365¹² ≈ 4472¹²` 假解 |
| `01` 数学的诞生 | 从尼罗河到「看不见的图案」 | **12 节测地绳实验**：调节三边绳段数，点亮 `3-4-5` 黄金直角 |
| `02` 直觉会骗人 | 为什么不能只靠「试一试」？ | **31 块反例猎手**：圆周加点验证 `1 → 2 → 4 → 8 → 16 → 31` 莫泽圆分割反例 |
| `03` 公理与证明 | 定义、公理与不会倒塌的大厦 | **公理大厦工程师**：依次点亮逻辑积木并拖拽三角形进行「无限变形测试」 |
| `04` 五次跃迁 | 从丈量土地到描绘宇宙 | **时空弯曲探索者**：拖动曲率滑块将平面 `180°` 弯成 `270°` 球面并进入 3D 地球八分仪拆解 |
| `05` 数学家的工作 | 数学家每天到底在做什么？ | **跨海大桥见证者**：启动怀尔斯反证法跨海大桥演示并探索椭圆曲线加密彩蛋 |
| `06` 终幕 | 证明，是人类给宇宙写下的永恒情书 | **探索护照 / 自由实验室**：解锁并重温全部 6 个数学实验 |

## 本地开发与构建

环境要求：**Node.js >= 20**、**pnpm >= 9**。

```bash
pnpm install        # 安装依赖
pnpm dev            # 启动本地开发服务器
pnpm test           # 运行 Vitest 单元测试（18 项数学内核与音频缓存测试）
pnpm build          # TypeScript 类型检查并构建静态产物到 dist/
pnpm preview        # 本地预览 dist/ 构建结果
```

## 目录结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages 自动测试、构建与发布工作流
├── public/audio/                  # 22 段中文旁白 MP3 与 manifest.json
├── scripts/generate-tts.mjs       # 批量生成旁白音频与时长清单的脚本
└── src/
    ├── audio/                     # 音频预取缓存与播放引擎
    ├── components/                # 剧场顶部星轨、底部控制台与图标
    ├── math/                      # 费马大数、莫泽圆、几何、椭圆曲线与 3D 八分仪计算内核
    ├── scenes/                    # 7 幕对应场景与交互实验组件
    ├── story/scenes.ts            # 7 幕 22 节拍文案与旁白脚本定义
    └── styles/                    # 主题变量与剧场样式
```

## 重新生成中文旁白音频（可选）

如果修改了 `src/story/scenes.ts` 中的旁白台词，可重新生成对应的 MP3 与 `public/audio/manifest.json`：

1. 使用默认引擎（火山引擎 `speech-cli`）：
   ```bash
   speech-cli auth login
   pnpm tts:generate
   ```
2. 或使用 `edge-tts` 作为备选引擎：
   ```bash
   node scripts/generate-tts.mjs --engine edge-tts
   ```
3. 如 `speech-cli`、`ffprobe` 或 `python3` 不在默认 `PATH` 中，可通过环境变量 `SPEECH_CLI`、`FFPROBE_BIN`、`PYTHON_BIN` 指定。完成后重新执行 `pnpm build` 即可生效。

## 部署到 GitHub Pages

本仓库已配置 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)：

1. 在 GitHub 仓库的 **Settings → Pages** 中将 **Source** 设为 **GitHub Actions**。
2. 每次向 `main` 分支推送代码时，工作流会自动执行 `pnpm test`、`pnpm build` 并将 `dist/` 部署到 GitHub Pages。
3. 也可在 GitHub 仓库 **Actions** 页面手动触发一次部署。

## 开源协议

本项目采用 [MIT License](./LICENSE) 开源。

