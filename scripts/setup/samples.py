"""Render synthetic reference documents with the backend development environment."""

import json
from pathlib import Path

from docx import Document
from fpdf import FPDF

data = Path(__file__).resolve().parents[2] / "data"
output = data / "sample-documents"
output.mkdir(exist_ok=True)
doc = Document()
pdf = FPDF()
pdf.add_page()
for rule in json.loads((data / "synthetic-guidelines/robotics.json").read_text()):
    title = f"{rule['id']}  {rule['title']}"
    doc.add_heading(title, 2)
    doc.add_paragraph(rule["text"])
    pdf.set_font("Helvetica", "B", 12)
    pdf.multi_cell(0, 6, title, new_x="LMARGIN")
    pdf.set_font("Helvetica", size=10)
    pdf.multi_cell(0, 5, rule["text"], new_x="LMARGIN")
    pdf.ln(3)
pdf.output(output / "robotics.pdf")
doc.save(output / "robotics.docx")
