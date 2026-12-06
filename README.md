# PDF Textbook Publishing

On Windows, follow the [native PowerShell installation and platform notes](WINDOWS.md).

An AI agent skill for transforming course content into professional, readable, publication-quality PDF textbooks while preserving the original teaching structure, mathematical expressions, illustrations, and learning experience.

[中文说明](README.zh-CN.md) · [Install and render the example](INSTALL.md) · [Download the sample textbook](examples/two-spins/two-spins.pdf)

![A printed probability lesson with a grid of possible outcomes, a frequency table and a worked calculation](docs/previews/lesson.png)

## From a taught lesson to a printed chapter

A lesson often depends on the order in which a diagram, assumption and worked example appear. This skill grew out of turning completed lessons into a book that a student could read away from the chat. The author supplies the approved manuscript and assets. The agent removes repeated session headers and progress messages, keeps the reasoning in its original order, and prepares a structured course project for the renderer.

- Publish one lesson, bind a chapter, or typeset an entire course. Bound editions rebuild the contents, bookmarks, cross-references and body page numbers from the source.
- Set mathematical expressions with KaTeX. Keep captions with figures and group a derivation with its definitions. A chapter review starts on its own page when the manuscript includes one.
- Print in Chinese on A4 using Source Han Sans, flush-left paragraph openings and restrained blue headings. The table design and figure labels also support grayscale reading.

## Course colors

The default print theme uses deep blue headings. To customize one course, copy the skill and edit the three color variables at the top of `assets/textbook.css`. Set `--blue` for headings and in-text references, `--warn` for emphasis, and `--tint` for table headers. Artwork keeps its own colors. [Example palette and instructions](skills/pdf-textbook-publishing/README.md)

## Read the result

The original two-page example asks which sum is more likely after two fair, independent four-way spins. The first sheet has a clickable chapter and lesson entry. The second is numbered **1** and shows how the 16 ordered pairs lead to probabilities of **1/4** and **1/8**. Follow the figure reference or edit the supplied manuscript and render your own copy. [Contents preview](docs/previews/contents.png) · [PDF](examples/two-spins/two-spins.pdf) · [Editable source and vector illustration](examples/two-spins/)

## Install and invoke

On macOS or Linux, run the following from a directory where you want to keep the checkout. The copy step stops if that skill already exists.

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

Start a new Codex session in your course directory. Example requests:

- Explicit: `$pdf-textbook-publishing Bind the approved lessons in this folder into one chapter PDF. Keep their order, figures and worked examples.`
- Natural language: “Export this completed lesson as a standalone textbook PDF.”

The package includes agent instructions and a local renderer. The renderer accepts a book manifest, lesson JSON and local assets. For a chat transcript or an unstructured manuscript, prepare those inputs using the editing guide first. A single command then renders the complete book. [Input schema](skills/pdf-textbook-publishing/references/build.md) · [Example manifest](examples/two-spins/book.json)

## Runtime and limits

In v0.1.1, the same public chapter was installed and printed on native Windows (PowerShell), macOS and Ubuntu Linux. Each produced two A4 pages with working contents links and body folio 1. [Test results](https://github.com/liujian4095-tech/pdf-textbook-publishing/actions/runs/47613205763)

Install Node.js and npm, Python 3 with pypdf, Playwright with Chromium or compatible Chrome, KaTeX, and the specified Source Han Sans CN OTF fonts. The installation guide includes pinned package versions, font downloads and a first-print check. The renderer runs locally with trusted manuscripts and assets once its dependencies are installed. No hosted rendering account is needed. [Setup and troubleshooting](INSTALL.md)

The default typography and editorial guidance cover Chinese-language A4 textbooks. Browser or font changes can alter pagination. On macOS, a restricted Codex sandbox can prevent Chromium from launching. Check the final PDF for mathematical meaning, table breaks and legibility before handing it to students. [Proofing guide](skills/pdf-textbook-publishing/references/proof.md)

Original code, template and example material are MIT licensed. Embedded Source Han glyphs retain their font license. [MIT License](LICENSE) · [Third-party notices](LICENSING.md)
