# 制作资产与依赖来源

排版模板与分页逻辑取自项目所有者获准的本地教材制作工程。提取对象为最终 CSS、浏览器实测高度与分页程序、公式处理和 PDF 页标签/书签步骤。保留原字体、版面和分页代价；将原来的固定课名、讲数、行号与素材位置移到各课程稿源。属于样板编辑决定的微调由稿源的同页组和局部对齐表示。教材专属文字、图、图源授权和私有对话由课程工程单独保存。独立发行包中的自有代码、模板及原创样例采用 MIT 许可证。

| 资源 | 已复现的版本与用法 | 引用与许可 |
| --- | --- | --- |
| 思源黑体 CN | 2.005，简体中文子集，Regular 和 Bold 的静态 OTF。Regular 的 SHA-256 为 e2bc8a2e7f37474b774fff8db758681ece40bb6947a90d571bce9dd60671a8e4，Bold 为 62383707c086a32f3afd5e293f34c7eff64c7fea31f579fdc6cbe34d920519a6 | 项目提供字型；Adobe SIL Open Font License 1.1，保留字体名 Source。[上游字体与许可](https://github.com/adobe-fonts/source-han-sans) |
| KaTeX | 0.16.21，使用 npm 原版的 renderToString、CSS 和同发行包数学字型。通过原制作工程的 CSS 与字型核对 | 包的 LICENSE 为 MIT。保留原发行包与字体声明，作为用户环境依赖。[KaTeX 发行源码](https://github.com/KaTeX/KaTeX/tree/v0.16.21) |
| Playwright / 浏览器 | Playwright 1.62.1，Node.js 24.22.3，原样板使用 Chrome 158.0.8127.108 的打印引擎。支持既有 Chromium 可执行文件 | Playwright 为 Apache-2.0。浏览器及其第三方条款随实际发行版；均由环境提供。[Playwright](https://github.com/microsoft/playwright) |
| pypdf | 6.21.4，在已生成的 PDF 上增量写入书签、目录页标签和正文页码 | BSD-3-Clause。[pypdf](https://github.com/py-pdf/pypdf) |

安装目录包含教材编辑规则、版式与渲染代码。课程稿源、完整字体及逐次校样输出由各课程工程自行保存。示例 PDF 仅使用随附许可涵盖的思源黑体字形。独立仓库根目录的 LICENSE 和 LICENSING.md 分别列出自有内容与第三方资源的适用条款。
