# 稿源和执行

已配置本机共享依赖时，可以先执行 `. "$HOME/.local/share/skill-workbench/pdf-textbook-publishing/env.sh"`，作用域为当前排版进程。独立安装可直接按下述方式配置工程依赖。只排版可信的本地稿源和已核对的素材。

在课程工程内维护 UTF-8 的 book.json、分讲 JSON、图片和字体。生成代码只读 Skill 目录。使用公开的 Node.js、Playwright、Chromium、KaTeX 和 Python 3 的 pypdf。实测版本与来源见[依赖记录](sources.md)。可使用工程已配置的依赖；如需安装，按所在环境已有授权提供。Node 依赖从课程工程解析。新工程可复用 [npm 依赖清单](../assets/package.json)；已有 package.json 时按所列版本合并依赖。PDF 导航已用 pypdf 6.21.4 验证。浏览器默认使用 Playwright 已配置的 Chromium，也可用 CHROME_BIN 指定现有可执行文件。BOOK_PYTHON 可指定已装 pypdf 的解释器。

在课程工程的 fonts-src 下放置 SourceHanSansCN-Regular.otf 和 SourceHanSansCN-Bold.otf，或用 BOOK_FONT_DIR 指定含这两个文件的目录。保持文件原始身份。中文字体与数学字形分别由思源黑体与 KaTeX 提供，缺件时先补齐。成品及工作数据输出到一个新目录。

```sh
node "$SKILL_DIR/scripts/render.mjs" ./book.json ./proof-01
```

SKILL_DIR 取当前实际加载的 Skill 目录。生成的 book.pdf 已有书签和页码标签。layout.json 与 formulas.json 是含稿件内容的本地校样证据，同课程原稿一起保管。

## 书的结构

```json
{"title":"课程名","series":"目录上方的课程名","mode":"chapter","chapters":[
  {"title":"章名","units":[
    {"kind":"lesson","title":"讲名","file":"lesson.json"},
    {"kind":"review","title":"章末复习","file":"review.json"}
  ]}
]}
```

单讲限一章一讲，从正文第 1 页起。单章和整课按清单顺序排全部内容；目录在正文前，每章的复习置于章尾单独起页。目录多页时沿用同一字号，正文连续计数。未提供复习原稿时不自行出题。单讲／单章抽出出版时，重新选择清单节点并复排，核对所引用的目标仍在书内。

题名取 book.title。可选 metadata 对象以字符串提供 author、subject、keywords 和 language；例如 `{"subject":"材料的弹性响应","language":"zh-CN"}`。关键词可用逗号分隔。语言采用 Node.js Intl 支持的 BCP 47 标签（如 zh-CN、en），默认为 zh-CN；其余缺省项留空。信息来自获准的书目资料。

每份讲稿是按原稿顺序的对象数组，含 t 和 html。通常由模板从 unit.title 生成标题。合订时在每章首个自动标题前同时展示不同名的章名。要沿用原有的单层章首，可在 book.json 设置 `"chapterHeadings": false`。首块已有 lesson 或 reviewtitle 时尊重其正文标题，导航仍取清单；编校时核对两者。常用块为 section、sub、para、list、figure、table、eq、note、ask、source、minititle。用被动 HTML 片段和项目内相对图片路径，普通文本先做 HTML 转义。图像用 figure/img/figcaption，符号、图源和题设归入对应块。表用 table/thead/tbody；数字列按位数与用途统一对齐。超一页的表在完整行处分段并重复表头和单位。程序清单在 para 中用标准 `<pre><code>…</code></pre>`，先转义代码，保留缩进。长行可在纸面软折行；超过一页的程序在语句组之间分块。

```json
[
  {"t":"section","html":"本讲主题"},
  {"t":"eq","anchor":"area","pack":"area-key","html":"<span class=\"display\" data-tex=\"A=bh\"></span>"},
  {"t":"para","pack":"area-key","html":"矩形面积 A，宽 b、高 h，使用相同的长度单位。"},
  {"t":"para","html":"见第 <a data-page-ref=\"area\"></a> 页。"}
]
```

相连块可设相同 pack 保持同页，同一讲内同名 pack 的首尾均被锁在一起；过大的组需按原意拆分。align 为 left 时可保留源稿局部左对齐，其余正文沿模板两端对齐。用全书唯一的 anchor 保留直接链接。需要随合订自动重编号时，在目标块内置入 `<span data-number="figure"></span>`（亦支持 table、equation），引用位置放 `<a data-ref="目标块标识"></a>`。页码引用用 data-page-ref。题目中的原始编号或真正引用外部书刊的编号按原文保留。
