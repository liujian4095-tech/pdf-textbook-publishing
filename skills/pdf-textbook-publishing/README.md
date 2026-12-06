# 课程教材 PDF 出版

从已定稿的课程制作单讲、章节或合订教材。课程清单、输入格式和渲染依赖见[工程与渲染](references/build.md)。

## 为一门课更换配色

在课程工程中，将实际使用的 Skill 完整复制到新目录。例如，先让 `SKILL_DIR` 指向本包，运行 `cp -R "$SKILL_DIR/." ./course-textbook-skill`。在副本的 `assets/textbook.css` 开头找到 `:root`，按需要替换颜色。下面是一组墨绿配色。

```css
--blue: #285743; /* 章、节、表头文字和正文中的图表链接 */
--warn: #8c411e; /* 警示文字 */
--tint: #eaf3ed; /* 表头底色 */
```

如需一并调整图注、来源链接或表线，可在同一处找到对应颜色。从课程工程调用副本，将输出写入新目录。

```sh
node ./course-textbook-skill/scripts/render.mjs ./book.json ./proof-green
```

打开 `proof-green/book.pdf` 对读标题、图注、表头和正文。照片、原图 SVG 的填色与描边，以及书稿自带的局部样式均由相应素材或书稿控制。
