# 课程教材 PDF 出版规范

Windows 用户请使用 [PowerShell 安装、试排与平台支持说明](WINDOWS.md)。

PDF Textbook Publishing 将已授完或定稿的课程整理为可打印的教材 PDF。讲解顺序、原理推导、公式、插图与例题沿用原稿，让学生在纸面上也能跟上原来的教学思路。

[English](README.md) · [安装与首次试排](INSTALL.md) · [下载示例教材](examples/two-spins/two-spins.pdf)

![概率课正文实页，含转盘结果矩阵、频数表、概率算式与自检题](docs/previews/lesson.png)

## 从授课稿到教材

这个项目始于把已经讲过的课程整理成可反复阅读的纸本。一段推导旁的符号说明、一张图前的设问，都可能决定学生能否理解下一步。编校时，以教师确认的稿源为准，去掉重复的讲名横幅、进度提示和导出备注，保留论证、适用条件、数据来源及原有的讲授安排。

- **单讲、单章或整课。** 三种输出共用一套模板。合订时从稿源重新生成目录、书签、交叉引用和连续正文页码。
- **按知识关系分页。** 用 KaTeX 排公式，把图注与图形、关键推导与符号说明编为同页组。稿源有章末复习时，复习独立起页。
- **适合中文 A4 阅读。** 白底、近黑正文、深蓝标题，正文顶格，以段距区分段落；表格用浅蓝表头与细线，便于屏幕阅读和灰度打印。

## 为一门课更换配色

默认使用深蓝主题。复制一份 Skill，在副本 `assets/textbook.css` 顶部修改 `--blue`（标题和正文引用）、`--warn`（警示）及 `--tint`（表头底色）。素材自身的配色由原图控制。[自定义示例与试排方式](skills/pdf-textbook-publishing/README.md)

## 看两页实际成品

原创概率课提出一个问题：四等分转盘独立转动两次，和为 5、和为 7 哪个更常见？第一页目录可以点击。第二张纸从正文第 **1** 页起，以一幅 16 格图、一张频数表和两组算式给出 **1/4** 与 **1/8**。可以直接阅读成品，也可以改动讲稿，用相同模板重排。[目录页预览](docs/previews/contents.png) · [示例 PDF](examples/two-spins/two-spins.pdf) · [完整可编辑稿源](examples/two-spins/)

## 安装与调用

在 macOS 或 Linux 的终端，从希望保存源码的位置执行。已有同名安装时，复制步骤会停止。

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/liujian4095-tech/pdf-textbook-publishing.git
cd pdf-textbook-publishing
( set -eu
  dest="$HOME/.agents/skills/pdf-textbook-publishing"
  mkdir -p "$HOME/.agents/skills"
  mkdir "$dest"
  cp -R skills/pdf-textbook-publishing/. "$dest/"
)
```

在课程目录新建 Codex 会话，可以显式输入 `$pdf-textbook-publishing 请把这些定稿按原讲序合订成一章教材 PDF，保留配图和推导。` 也可以直接说“把这份已定稿的课程导出为单讲教材 PDF”。

Skill 同时提供编校流程与本地排版程序。排版程序读取课程清单、分讲 JSON 和本地配图。对话记录或普通文档须先按编校流程整理成稿源。工程准备好后，一条命令即可重新排整本书。[稿源格式](skills/pdf-textbook-publishing/references/build.md) · [示例清单](examples/two-spins/book.json)

## 运行环境与已知限制

v0.1.1 已在原生 Windows（PowerShell）、macOS 和 Ubuntu Linux 安装并排印同一份公开概率课。三份 PDF 均为两页 A4，两个目录条目都能跳转，正文页码从 1 开始。 [三平台测试记录](https://github.com/liujian4095-tech/pdf-textbook-publishing/actions/runs/47613205763)

需要 Node.js、npm、Python 3、pypdf、Playwright、Chromium 或兼容 Chrome、KaTeX 和指定的思源黑体 CN 静态字型。安装指南给出了依赖版本、字体下载与试排命令。依赖就绪后可在本机用可信稿源离线排版。[安装与故障处理](INSTALL.md)

默认版式与编校规范针对中文 A4 教材。更换浏览器或字体版本可能改变分页，部分 macOS Codex 沙箱会阻止 Chromium 启动。交付前仍需逐页确认公式含义、跨页表格与图中文字。[纸样验收方法](skills/pdf-textbook-publishing/references/proof.md)

自有代码、模板与原创样例采用 MIT 许可证。样例内嵌的思源黑体字形沿用字体原许可。[MIT 许可证](LICENSE) · [第三方许可与来源](LICENSING.md)
