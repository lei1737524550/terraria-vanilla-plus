# Wiki 维护说明 / Maintenance

静态 GitHub Pages 项目，无需框架、依赖安装或构建步骤。

## 文件职责

- `index.html`：首页、模组正文、导航与工具入口。
- `assets/css/wiki.css`：配色、布局、图标与响应式样式。
- `assets/js/wiki.js`：双语切换、路由、图表、HTML 导出和替换、图片回退。
- `assets/js/announcements.js`：双语公告加载器。
- `announcements/index.json`：版本索引，最新版本排在第一项。
- `announcements/v<version>.zh-CN.txt`、`v<version>.en.txt`：独立 UTF-8 公告。第一行是标题，后面是正文。
- `remote_multiplayer/`：远程联机演示和 98 项网络协议参数；样式与脚本位于 `assets/css/` 和 `assets/js/`。
- `assets/wiki/`、`assets/sounds/`、`assets/stage-icons/`：原有资源。
- `ANNOS/` 和根目录 `announcements.txt`：兼容旧路径，新版首页不再读取。`ANNOS/v3.7.txt` 保留旧版较长的中文原稿；新的 V3.7 双语文件保留旧首页实际显示的公告。

## 新增公告

1. 创建 `v3.9.zh-CN.txt` 和 `v3.9.en.txt`（以 3.9 为例）。
2. 在 `announcements/index.json` 的 `releases` 首部插入 `{"version":"3.9"}`。
3. 分别切换中英文预览。无需修改 HTML 或 JavaScript；缺少译文时显示错误提示，不会用另一语言冒充。

## 本地预览和发布

```sh
python3 -m http.server 8080
```

访问 `http://127.0.0.1:8080/`。独立公告通过 HTTP 加载。HTML 导出会内联样式、脚本及已加载公告快照，媒体及工具入口仍使用项目相对路径。不要无意用导出快照覆盖模块化源码。

将本次交付覆盖合并至现有仓库，**不要删除** `assets/items/` 和 `terra_gift_simulator/`。它们未包含在用户提供的压缩包中，本次保留原路径，不重建这些目录。缺少物品图时显示 ID 或通用图标，不再反复访问第三方图床。完整发布前请保留或恢复这两个目录。

远程联机技术页支持简体中文和英文，保留全部 98 项参数及交互演示，与首页共享 `terraria-vanilla-plus-language` 语言偏好。英文参数与静态文案位于 `assets/js/remote-locale.js`，动态演示文案位于 `remote-demo.js`，参数搜索状态位于 `network-spec.js`。`NETWORK_SPEC.md` 为中文原始规范，`NETWORK_SPEC.en.md` 为英文译本。

## 参考规范

- [Google HTML/CSS Style Guide](https://google.github.io/styleguide/htmlcssguide.html)：结构、样式和行为分离，清晰命名，UTF-8。
- [web.dev — accessibility and JavaScript](https://web.dev/learn/accessibility/javascript)：保留语义控件、焦点和无障碍支持。

本次是渐进式重构，不宣称完整符合 Google 的所有代码规范。原模组内容、路线 ID、数值公式、媒体路径与第三方许可证保留。

## 本次检查范围

- 原始模组条目正文与 ID、V3.7 英文公告、全部 98 项 HTML 协议参数及 Markdown 规范比对通过。
- 原有资源逐文件字节比对通过；所有新增本地 CSS/JS 路径存在；JavaScript 语法检查通过。
- 使用模拟 HTTP 响应验证公告读取、切换中英文及折叠状态；内存渲染验证远程联机演示及参数搜索。
- 当前浏览器环境禁止本地 HTTP 导航，未完成真实 HTTP 部署、整页导出/替换、缺失资源恢复和完整移动端回归验收。发布前请通过上面的本地 HTTP 命令实际检查。
