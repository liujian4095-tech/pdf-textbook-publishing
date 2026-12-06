"""Apply the index and folios measured by the print template; verify the PDF destinations."""
import json
import sys
from pathlib import Path
from urllib.parse import unquote
from pypdf import PdfReader, PdfWriter
from pypdf.generic import Fit, NameObject, TextStringObject


def finish(directory):
    layout = json.loads((directory / "layout.json").read_text(encoding="utf-8"))
    pages, toc = layout["pages"], layout["toc"]
    front = sum(p["bodyPage"] is None for p in pages)
    source = directory / "raw.pdf"
    reader = PdfReader(source)
    if len(pages) != len(reader.pages) or front == len(pages):
        raise ValueError("Printed sheets disagree with the measured layout")
    writer = PdfWriter(str(source), incremental=True)
    writer.root_object.pop("/Outlines", None)
    metadata = layout.get("metadata", {})
    fields = {"author": "/Author", "subject": "/Subject", "keywords": "/Keywords"}
    pdf_metadata = {key: metadata[field] for field, key in fields.items() if field in metadata}
    pdf_metadata["/Title"] = layout["title"]
    writer.add_metadata(pdf_metadata)
    language = layout.get("language", "zh-CN")
    writer.root_object[NameObject("/Lang")] = TextStringObject(language)
    writer.root_object[NameObject("/PageMode")] = NameObject("/UseOutlines")
    if front:
        for index in range(front):
            writer.set_page_label(index, index, prefix="目录" if not index else f"目录 {index + 1}")
        writer.add_outline_item("目录", 0, fit=Fit.fit())
    writer.set_page_label(front, len(pages) - 1, style="/D", start=1)
    anchors = {it["anchor"]: it for it in layout["items"]}
    parent = None
    if not front:
        writer.add_outline_item(layout["title"], 0, fit=Fit.fit())
    for row in toc:
        index = row["physicalPage"] - 1
        if row["bodyPage"] != index + 1 - front:
            raise ValueError("Contents disagrees with the running folio")
        anchor = row["href"][1:]
        top = float(reader.pages[index].mediabox.top)
        if anchor in anchors:
            top = top - anchors[anchor]["boxPt"][1] + 3
        item = writer.add_outline_item(row["title"], index, parent=None if row["chapter"] else parent,
                                       fit=Fit.xyz(left=None, top=top, zoom=None), is_open=False)
        if row["chapter"]:
            parent = item
    target = directory / "book.pdf"
    writer.write(target)
    actual = PdfReader(target)
    if any(actual.metadata.get(key) != value for key, value in pdf_metadata.items()) or actual.root_object.get("/Lang") != language:
        raise ValueError("Document metadata was lost during PDF finishing")
    if actual.page_labels[front:] != [str(n) for n in range(1, len(pages) - front + 1)]:
        raise ValueError("Incorrect body page labels")
    names = {unquote(str(key)).lstrip('/#'): dest for key, dest in actual.named_destinations.items()}
    destinations = {key: item["page"] for key, item in anchors.items()}
    destinations.update({row["href"][1:]: row["physicalPage"] for row in toc})
    for page_number, (old, page) in enumerate(zip(reader.pages, actual.pages), start=1):
        if old.get_contents().get_data() != page.get_contents().get_data():
            raise ValueError("Navigation altered the printed page")
        links = set()
        for reference in page.get("/Annots", []):
            annot = reference.get_object()
            action = annot.get("/A", {})
            dest = annot.get("/Dest") or (action.get("/D") if action.get("/S") == "/GoTo" else None)
            if dest is not None:
                key = unquote(str(dest)).lstrip('/#')
                if key not in names:
                    raise ValueError(f"Unresolved printed link {key}")
                if key in destinations and actual.get_destination_page_number(names[key]) + 1 != destinations[key]:
                    raise ValueError(f"Printed link {key} lands on the wrong page")
                links.add(key)
        for row in (r for r in toc if r["frontPage"] == page_number):
            key = row["href"][1:]
            if key not in links or actual.get_destination_page_number(names[key]) + 1 != row["physicalPage"]:
                raise ValueError(f"Incorrect printed contents destination {key}")
    print(f"{len(pages)} pages, {front} contents pages, {len(toc)} verified contents links")


if __name__ == "__main__":
    finish(Path(sys.argv[1]))
