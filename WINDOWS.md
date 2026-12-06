# Windows PowerShell · 原生安装与试排

Use a PowerShell terminal with Git, Node.js 24 (including npm) and Python 3. In the examples below, Python is selected through the Windows Python launcher. If your Python installation only exposes `python.exe`, use `python -m venv` instead of `py -3 -m venv`. The installation target must be new.

从希望保存项目的目录执行。已有同名 Skill 时命令停止。新开 Codex 会话后可用 `$pdf-textbook-publishing` 调用。

```powershell
git clone --depth 1 --branch v0.1.1 https://github.com/liujian4095-tech/pdf-textbook-publishing.git
if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
Set-Location pdf-textbook-publishing
$src = (Resolve-Path 'skills/pdf-textbook-publishing').Path
$dest = Join-Path $HOME '.agents/skills/pdf-textbook-publishing'
if (Test-Path -LiteralPath $dest) { throw "Skill already exists: $dest" }
New-Item -ItemType Directory -Force (Split-Path $dest) | Out-Null
Copy-Item -LiteralPath $src -Destination $dest -Recurse -ErrorAction Stop
```

## Print the example · 重排示例

Run from the checkout in the same terminal. The commands create a separate project and invoke its Python interpreter directly. Virtual environment activation and execution-policy changes are unnecessary.

```powershell
$project = Join-Path $env:TEMP ("Textbook 试排 " + [guid]::NewGuid())
New-Item -ItemType Directory $project | Out-Null
Copy-Item examples/two-spins/book.json, examples/two-spins/lesson.json, examples/two-spins/outcomes.svg -Destination $project
Copy-Item (Join-Path $dest 'assets/package.json') $project
Set-Location -LiteralPath $project
npm.cmd install --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
py -3 -m venv .venv
if ($LASTEXITCODE -ne 0) { throw 'venv failed' }
$env:BOOK_PYTHON = (Resolve-Path '.venv/Scripts/python.exe').Path
& $env:BOOK_PYTHON -m pip install 'pypdf==6.21.4'
if ($LASTEXITCODE -ne 0) { throw 'pypdf installation failed' }
$env:BOOK_FONT_DIR = (New-Item -ItemType Directory fonts-src).FullName
$hashes = @{
  Regular = 'e2bc8a2e7f37474b774fff8db758681ece40bb6947a90d571bce9dd60671a8e4'
  Bold = '62383707c086a32f3afd5e293f34c7eff64c7fea31f579fdc6cbe34d920519a6'
}
foreach ($weight in $hashes.Keys) {
  $file = "SourceHanSansCN-$weight.otf"
  $path = Join-Path $env:BOOK_FONT_DIR $file
  Invoke-WebRequest "https://raw.githubusercontent.com/adobe-fonts/source-han-sans/2.005R/SubsetOTF/CN/$file" -OutFile $path -ErrorAction Stop
  if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hashes[$weight]) { throw "Font checksum mismatch: $file" }
}
npx.cmd --no-install playwright install chromium
if ($LASTEXITCODE -ne 0) { throw 'Chromium installation failed' }
node (Join-Path $dest 'scripts/render.mjs') ./book.json ./proof-01
if ($LASTEXITCODE -ne 0) { throw 'Print failed' }
```

Open `proof-01/book.pdf`. Expect a clickable contents page followed by body page 1. For an existing Chrome/Chromium installation, set `$env:CHROME_BIN` to the full executable path and skip the browser download. Paths may include spaces. Use local disk paths for the manuscript and assets, and relative forward-slash URLs for images in HTML. Network shares have not been validated.

公开概率课预期两页，目录的两个条目都跳到第二张纸。复排时选用新的输出目录。浏览器与字体版本可能影响换行和分页。

## Platform verification · 平台验证

All three native GitHub-hosted runners installed the skill and printed the same public probability lesson using Playwright Chromium. Each PDF had two A4 sheets, two verified contents destinations, bookmarks, and body folio **1**. [Three-platform run](https://github.com/liujian4095-tech/pdf-textbook-publishing/actions/runs/47613205763)

| Platform | Installation and rendering verified |
| --- | --- |
| Windows | Native PowerShell, the documented copy and print commands, a fresh Python virtual environment, checked Source Han fonts, and Chromium. No WSL. |
| macOS | An isolated skill copy and Playwright Chromium on the hosted runner. A separate local test used installed Google Chrome. |
| Ubuntu Linux | An isolated skill copy, Chromium system libraries, checked Source Han fonts, and Playwright Chromium. |

三套系统均从同一份公开稿源实际生成 PDF，并核验目录目标和正文页码。Windows 使用原生 PowerShell，macOS 另用本机 Chrome 复排。上述结果覆盖本地磁盘、指定字体和示例教材。网络共享路径、其他浏览器及 Linux 发行版尚未实测。
