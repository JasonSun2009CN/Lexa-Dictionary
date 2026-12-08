# Lexa 词典

一个轻量、免费、离线优先的欧路词典平替。自研界面，导入的 mdx 词库用接近欧路的阅读排版呈现。

- **同一套代码**：浏览器 PWA + macOS 桌面应用（Tauri 2）
- **本地优先**：mdx 解析、生词本、历史都在本机完成，不上传文件
- **没有订阅**：没有账号、没有云同步、没有广告

## 功能

- **查词**：内置约 40 个精选词条，导入 mdx 后可多词典并列展示；支持前缀候选、拼写建议、未收录时跳转 Wiktionary / Google。
- **mdx 词库**：支持 MDict 1.x / 2.0、zlib / LZO 压缩、常见加密词头（`Encrypted=1/2`）；在 Web Worker 中建索引，界面不卡顿。
- **词库排序**：拖动词库左侧手柄，或用上移 / 下移按钮调整多本词典的顺序；查词结果、候选词和侧栏列表都按此顺序排列，顺序保存在本地。
- **欧路式释义**：导入词典的 HTML 在独立 Shadow DOM 中渲染，保留原词典的排版、颜色与链接；已适配 Oxford、Collins、Merriam-Webster 等常见词库的自定义标签、`@@@LINK` 重定向，以及 `entry://` / `bword://` / `d:` / `x:` 跳转。
- **深色模式**：导入词库中硬编码的深色文字和浅色底纹会自动调亮 / 压暗，旧版词典在深色主题下也能看清。
- **发音**：有道在线发音（美/英），失败时回退到系统语音合成。
- **生词本**：标签、笔记、掌握度、筛选、排序、导出备份。
- **记忆曲线**：按「忘记了 / 有点印象 / 记得 / 太简单」计算下次复习时间，支持自由复习。
- **取词**：网页版搜索框支持剪贴板取词；桌面版支持剪贴板监听和 `⌥⌘D` 全局快捷键。
- **历史与设置**：按天分组的查询历史；浅色 / 深色 / 跟随系统、释义字号、紧凑排版、每日目标。
- **PWA**：可安装到桌面或手机主屏，离线缓存应用外壳。

## 技术栈

| 层 | 选择 |
| --- | --- |
| 前端 | Vite + React 19 + TypeScript |
| 状态 | Zustand |
| 本地存储 | IndexedDB（`idb`） |
| mdx 解析 | 自研 `MdxParser`（参考 MIT `mdict-js` 逻辑） |
| 压缩 | `pako`（zlib）、`lzo1x`（LZO） |
| 安全渲染 | DOMPurify + Shadow DOM |
| 图标 | lucide-react |
| 桌面壳 | Tauri 2（clipboard-manager / global-shortcut） |
| 样式 | 手写 CSS，无 UI 框架 |

## 开始使用

### 网页版 / PWA

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 产物在 dist/
npm run preview    # 预览生产构建
```

生产构建部署后，用 Chrome / Edge / Safari 的“安装应用”即可作为 PWA 使用。

### macOS 桌面版

需要 Node.js、Rust（1.85+）和 Xcode Command Line Tools。

```bash
npm install
npm run tauri dev     # 开发模式，自动启动 Vite
npm run tauri build   # 打包 .app / .dmg
```

打包产物位于 `src-tauri/target/release/bundle/`。

安装到本机后，聚焦搜索（Spotlight）里输入 `Lexa` 即可打开：

```bash
ditto src-tauri/target/release/bundle/macos/Lexa.app /Applications/Lexa.app
open -a Lexa
```

> 本地自行构建的版本没有隔离属性，可以直接运行。从 GitHub 下载的版本未做 Apple 公证，首次打开若被拦截，请右键选择“打开”，或执行 `xattr -dr com.apple.quarantine /Applications/Lexa.app`。

## 导入 mdx

1. 打开「词库」。
2. 把 `.mdx` 拖进页面，或点「导入 mdx」。
3. 首次导入会在本地建立词条索引，较大的词典需要几秒。

说明：

- 只保存词库文件与索引到 IndexedDB，不上传服务器。
- 当前版本支持 **mdx**；**mdd**（图片 / 发音资源包）会在后续版本支持。
- 支持 MDict 1.x / 2.0、zlib / LZO、常见加密词头；个别引擎变体若无法导入，请附文件名与词典信息反馈。
- 词库版权归原作者所有，请确保你拥有合法使用权。本仓库不附带任何商业词典内容。

## 快捷键

| 快捷键 | 作用 |
| --- | --- |
| `⌘K` / `Ctrl+K` | 聚焦搜索框 |
| `↑` / `↓` | 选择候选词 |
| `↵` | 查询 |
| `⌥⌘D` | 桌面版：从剪贴板取词并唤醒窗口 |
| `Esc` | 关闭候选 / 退出取词浮层 |

## 数据与隐私

- 词库、生词本、历史、设置都保存在本机 IndexedDB。
- 只有发音会请求 `dict.youdao.com`；失败时使用系统 TTS。除此之外没有网络请求。
- 设置页可导出 JSON 备份（生词本、标签、笔记、历史、设置，不含 mdx 文件），也可恢复备份。
- 网页版受浏览器权限限制：剪贴板读取需要用户手势或授权；桌面版能力更完整。

## 项目结构

```text
src/
  components/        页面与通用组件
  hooks/             剪贴板取词
  lib/
    mdx/             mdx 解析、Worker、RPC、RIPEMD-128
    builtin.ts       内置词典
    db.ts            IndexedDB
    dictStyles.ts    Shadow DOM 内的词典排版
  store/             Zustand：词库 / 学习数据 / 界面
  styles/            base.css + app.css
src-tauri/           Tauri 2 桌面壳
public/              PWA manifest、Service Worker、图标
```

参与开发（包括 AI agent）前请先读 [`AGENT.md`](./AGENT.md)：里面有必须先确认的事项、文档同步要求、词典兼容性验证清单和发布约定。

## 发布

推送 `v` 开头的 tag 会自动触发 GitHub Actions，构建 macOS 通用包（Apple Silicon + Intel）并创建 Release：

```bash
git tag v0.1.0
git push origin v0.1.0
```

工作流位于 `.github/workflows/release.yml`，版本号会从 tag 自动同步到 `src-tauri/tauri.conf.json`，产物是可直接分发的 `.dmg`。

> 未配置 Apple Developer 证书时，CI 产物不会公证。首次打开被 macOS 拦截时，右键选择“打开”，或执行 `xattr -dr com.apple.quarantine /Applications/Lexa.app`。

## 已知限制与路线图

- [ ] mdd 资源包（内嵌图片 / 音频）。目前会忽略 mdd，缺失的发音图标会回退到系统 TTS，缺失的图片会被隐藏。
- [ ] 真正的系统级划词（桌面端）
- [ ] 词库分组、排序与更完整的兼容性测试
- [ ] 发音音频缓存、更多离线语音
- [ ] 导入进度可取消、失败重试

### 已验证的词库

以下词库已在浏览器与桌面版中实际导入、查词、跳转验证：

| 词库 | 词条数 | 说明 |
| --- | ---: | --- |
| 牛津高阶英汉双解词典（第 10 版） | 310,088 | 自定义标签、`sound://` 发音、`@@@LINK` 重定向 |
| 牛津高阶英汉双解词典（第 9 版） | 205,027 | `xhtml:` 命名空间标签、`entry://entry://` 跳转、`snd://` 发音 |
| 牛津高阶英汉双解词典（第 7 版） | 42,481 | 旧式 `<font>` 内联样式，深色模式自动适配 |
| Collins COBUILD (CN) | 34,414 | 类样式释义、空词头（BOM）恢复 |
| Collins Cobuild Audio | 33,796 | 发音词库，`sound://` 链接回退到 TTS |
| Merriam-Webster 同义词辞典 | 24,148 | `bword://` 同义词跳转、控制字符清理 |

> 不同词典引擎产出的 HTML 差异很大。遇到未适配的标签或链接，欢迎附上词库名称反馈。

## 第三方与致谢

- mdx 解析逻辑参考了 [mdict-js](https://github.com/liusishuang/mdict-js)（MIT）。
- [lzo1x](https://www.npmjs.com/package/lzo1x)（MIT）用于 LZO 解压。
- RIPEMD-128 实现为项目内自包含代码，参考公开算法与常见 MIT 实现。
- 图标来自 [lucide](https://lucide.dev)（ISC）。
- 在线发音由有道词典提供，仅作为便利接口，音频版权归其所有。

## License

[MIT](LICENSE)
