# 安装和首次试排 · Installation and first print

Windows 原生安装与试排见 [PowerShell guide / 平台支持](WINDOWS.md)。

以下命令适用于 macOS / Linux 的 POSIX shell。从 v0.1.1 源码根目录执行。Get the v0.1.1 checkout with the clone command in the README. Install the skill once per user. Use a new working directory for each course.

## 安装 Skill · Install the skill

```sh
(
  set -eu
  target="$HOME/.agents/skills/pdf-textbook-publishing"
  mkdir -p "$HOME/.agents/skills"
  mkdir "$target"
  cp -R skills/pdf-textbook-publishing/. "$target/"
)
```

目标目录已存在时命令会停止。已有工作台管理的版本请使用其现有的更新或回滚入口。Open a new Codex session and invoke `$pdf-textbook-publishing`. An existing installation is left for its own installer to manage. The skill can also be used by running its renderer directly.

## 独立工程 · Standalone course project

已验证 Node.js 24、Playwright 1.62.1、KaTeX 0.16.21、Python 3 与 pypdf 6.21.4。需 npm、浏览器及两份指定的字型。The instructions below use npm, a Python virtual environment and the project's own dependencies. The example copies only the manuscript and figure into a clean course directory.

```sh
set -eu
skill="$HOME/.agents/skills/pdf-textbook-publishing"
project=$(mktemp -d)
cp examples/two-spins/book.json examples/two-spins/lesson.json examples/two-spins/outcomes.svg "$project/"
cp "$skill/assets/package.json" "$project/package.json"
cd "$project"
npm install --ignore-scripts
python3 -m venv .venv
.venv/bin/python -m pip install 'pypdf==6.21.4'
export BOOK_PYTHON="$PWD/.venv/bin/python"
mkdir fonts-src
```

从 [Adobe 思源黑体](https://github.com/adobe-fonts/source-han-sans/releases/tag/2.005R)取得 CN 静态 OTF 字体，将 `SourceHanSansCN-Regular.otf` 和 `SourceHanSansCN-Bold.otf` 放入此处的 `fonts-src/`。SHA-256 见[来源记录](skills/pdf-textbook-publishing/references/sources.md)。Use the CN subset OTFs, version 2.005; a shared directory can be selected with `BOOK_FONT_DIR`.

在上述课程目录可直接下载并核对两份字体。These commands fetch the tagged upstream files and verify their SHA-256 digests.

```sh
font_url=https://raw.githubusercontent.com/adobe-fonts/source-han-sans/2.005R/SubsetOTF/CN
for weight in Regular Bold; do
  curl -fLSs --retry 2 "$font_url/SourceHanSansCN-$weight.otf" -o "fonts-src/SourceHanSansCN-$weight.otf"
done
python3 - <<'FONT'
from pathlib import Path
from hashlib import sha256
fonts = {
    'Regular': 'e2bc8a2e7f37474b774fff8db758681ece40bb6947a90d571bce9dd60671a8e4',
    'Bold': '62383707c086a32f3afd5e293f34c7eff64c7fea31f579fdc6cbe34d920519a6',
}
for weight, digest in fonts.items():
    path = Path('fonts-src') / f'SourceHanSansCN-{weight}.otf'
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise SystemExit(f'Font checksum mismatch: {path}')
FONT
```

使用现有 Chromium/Chrome 时，设置 `CHROME_BIN` 为可执行文件的完整路径；若使用 Playwright 管理的 Chromium，执行下列第一条命令。On Linux install the browser's system libraries if the host lacks them. To use a compatible existing browser, set `CHROME_BIN` and skip the browser download.

```sh
npx --no-install playwright install chromium
node "$skill/scripts/render.mjs" "$PWD/book.json" "$PWD/proof-01"
```

打开 `proof-01/book.pdf`，点目录中的讲名并核对页码。演示应有两页，正文印为第 1 页，和为 5 与和为 7 的概率分别为 1/4 和 1/8。再次排版请换新的输出目录。Open the generated PDF and follow the contents link. The check figure and table should agree. Pick a new output directory for each run. Browser and font revisions can alter line breaks. The local proof JSON includes manuscript text.

部分 macOS Codex 沙箱会阻止 Chromium 启动。出现此情况时，保留稿源，在允许该浏览器运行的本地环境执行同一条排版命令，再按模板校样。Some macOS sandboxes prevent the browser from launching. Re-run the same renderer in a local environment that permits Chromium and check the resulting pages.

[稿源格式、模式与交叉引用 / Manuscript schema](skills/pdf-textbook-publishing/references/build.md) · [纸样验收 / Proofing](skills/pdf-textbook-publishing/references/proof.md)
