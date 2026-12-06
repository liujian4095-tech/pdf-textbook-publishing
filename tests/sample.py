"""Install a copy and print the public two-spin chapter in a clean course directory."""
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request

from pypdf import PdfReader


def run(*args, cwd, env=None):
    subprocess.run(args, cwd=cwd, env=env, check=True)


def main():
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix="Textbook 课程 ") as directory:
        base = Path(directory)
        skill = base / ".agents/skills/pdf-textbook-publishing"
        shutil.copytree(root / "skills/pdf-textbook-publishing", skill)
        course = base / "course with spaces"
        course.mkdir()
        for name in ("book.json", "lesson.json", "outcomes.svg"):
            shutil.copy2(root / "examples/two-spins" / name, course / name)
        shutil.copy2(skill / "assets/package.json", course)
        run(shutil.which("npm.cmd" if os.name == "nt" else "npm"), "install", "--ignore-scripts", cwd=course)
        cli = course / "node_modules/playwright/cli.js"
        if not os.environ.get("CHROME_BIN"):
            args = ["--with-deps"] if sys.platform == "linux" else []
            run("node", cli, "install", *args, "chromium", cwd=course)
        fonts = course / "fonts-src"
        fonts.mkdir()
        for weight, digest in {
            "Regular": "e2bc8a2e7f37474b774fff8db758681ece40bb6947a90d571bce9dd60671a8e4",
            "Bold": "62383707c086a32f3afd5e293f34c7eff64c7fea31f579fdc6cbe34d920519a6",
        }.items():
            name = f"SourceHanSansCN-{weight}.otf"
            with urllib.request.urlopen("https://raw.githubusercontent.com/adobe-fonts/source-han-sans/2.005R/SubsetOTF/CN/" + name, timeout=90) as response:
                data = response.read()
            assert hashlib.sha256(data).hexdigest() == digest
            (fonts / name).write_bytes(data)
        env = dict(os.environ, BOOK_PYTHON=sys.executable, BOOK_FONT_DIR=str(fonts))
        run("node", skill / "scripts/render.mjs", course / "book.json", course / "proof", cwd=course, env=env)
        verify(course / "proof/book.pdf")


def verify(path):
    pdf = PdfReader(path)
    assert len(pdf.pages) == 2 and pdf.page_labels == ["目录", "1"]
    links = pdf.pages[0]["/Annots"]
    assert len(links) == 2 and pdf.outline
    print("PASS: two sheets, two contents links, body folio 1")



if __name__ == "__main__":
    if len(sys.argv) == 2:
        verify(Path(sys.argv[1]))
    else:
        main()
