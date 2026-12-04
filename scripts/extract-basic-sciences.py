#!/usr/bin/env python3
"""Adds the Ciencias Básicas timetables to src/data/schedule.json.

Usage: python3 scripts/extract-basic-sciences.py   (run from the repository root; needs `pdftotext`)

Sources, all in docs/sources/:
- Horarios-AGA-1oC-y-Anual-2026.pdf, Horarios-AM-I-1oC-y-Anual-2026.pdf and
  Horarios-AM-II-1oC-y-Anual-2026.pdf: Álgebra y Geometría Analítica, Análisis Matemático I and II,
  "1º Cuatrimestre y Anual 2026". The sheets give only the shift (M/T/N), the day and the division
  code. Their régimen de cursada (stated by the project team) is: annual = 5 weekly hours in one
  "módulo" (one day), semester = 10 weekly hours in two módulos (two days). A módulo is the whole
  shift block, modules 1 to 5 (the same block Química prints as "1/5"). The modality is therefore
  read from the number of days of a division, and each entry says so in its `note`.
- frba-quimica-general-horarios-2026-12-04.html: Química General, 1er cuatrimestre 2026. It prints
  the modules ("1/5" = hours 1 to 5 of the shift), the cycle (ANUAL / CUATR) and marks virtual
  courses with "*".

Probabilidad y Estadística is NOT loaded: its régimen (annual 3 h, semester 6 h per week) does not
say in which modules the class is held, nor which division is annual and which semester.

Re-running replaces the entries of these four subjects and keeps everything else.
"""
import html
import json
import re
import subprocess
import sys
from html.parser import HTMLParser

SCHEDULE = "src/data/schedule.json"
SRC = "docs/sources"
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]
SHIFTS = {"M": "morning", "T": "afternoon", "N": "evening"}
BLOCK = [1, 2, 3, 4, 5]  # the whole shift block

SHEETS = [
    ("algebra-y-geometria-analitica", "ÁLGEBRA Y GEOMETRÍA ANALÍTICA", "Horarios-AGA-1oC-y-Anual-2026.pdf"),
    ("analisis-matematico-1", "ANÁLISIS MATEMÁTICO I", "Horarios-AM-I-1oC-y-Anual-2026.pdf"),
    ("analisis-matematico-2", "ANÁLISIS MATEMÁTICO II", "Horarios-AM-II-1oC-y-Anual-2026.pdf"),
]
SHEET_NOTE = {
    "es": "La hoja solo indica turno y día. Los módulos 1 a 5 del turno y la modalidad salen del régimen de cursada informado por el equipo del proyecto (anual: 5 hs semanales en un módulo; cuatrimestral: 10 hs semanales en dos módulos).",
}
VIRTUAL_NOTE = {"es": "Curso virtual."}


def parse_sheet(path):
    """Rows of a `pdftotext -layout` timetable: (division, shift, [day indexes])."""
    text = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True, check=True).stdout
    centers = None
    divisions = {}
    for line in text.splitlines():
        if "Docente" in line and "Turno" in line:
            centers = [line.index(d) + len(d) / 2 for d in DAY_NAMES]
            continue
        if centers is None:
            continue
        m = re.match(r"^(.+?)\s+([MTN])\s+(?=\S)", line)
        if not m:
            continue
        shift = SHIFTS[m.group(2)]
        for code in re.finditer(r"[AZV]\d{4}", line[m.end() - 1 :]):
            middle = m.end() - 1 + code.start() + len(code.group(0)) / 2
            day = min(range(6), key=lambda i: abs(centers[i] - middle))
            entry = divisions.setdefault(code.group(0), {"shift": shift, "days": set()})
            if entry["shift"] != shift:
                sys.exit(f"{path}: division {code.group(0)} appears in two shifts")
            entry["days"].add(day)
    return divisions


def sheet_entries():
    entries = []
    for subject_id, sheet_name, pdf in SHEETS:
        divisions = parse_sheet(f"{SRC}/{pdf}")
        for code in sorted(divisions):
            d = divisions[code]
            days = sorted(d["days"])
            if len(days) > 2:
                sys.exit(f"{pdf}: {code} has {len(days)} days; the régimen only has one or two módulos")
            entries.append(
                {
                    "subjectId": subject_id,
                    "division": code,
                    "shifts": [d["shift"]],
                    "modality": "annual" if len(days) == 1 else "semester",
                    "slots": [{"day": DAYS[i], "modules": BLOCK} for i in days],
                    "sheetCode": None,
                    "sheetName": sheet_name,
                    "note": SHEET_NOTE,
                }
            )
        print(f"{subject_id}: {len(divisions)} divisions", file=sys.stderr)
    return entries


class Chemistry(HTMLParser):
    """Walks the page keeping the last cuatrimestre and shift headings and every table row."""

    def __init__(self):
        super().__init__()
        self.term = self.shift = None
        self.rows = []  # (term, shift, [cells])
        self.row = self.cell = self.para = None

    def handle_starttag(self, tag, attrs):
        if tag == "p":
            self.para = ""
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data
        elif self.para is not None:
            self.para += data

    def handle_endtag(self, tag):
        if tag == "p" and self.para is not None:
            text = re.sub(r"\s+", " ", html.unescape(self.para)).upper()
            if m := re.search(r"(1ER|2DO) CUATRIMESTRE", text):
                self.term = m.group(1)
            if m := re.search(r"TURNO (MAÑANA|TARDE|NOCHE)", text):
                self.shift = m.group(1)
            self.para = None
        elif tag in ("td", "th") and self.cell is not None and self.row is not None:
            self.row.append(re.sub(r"\s+", " ", html.unescape(self.cell).replace("\xa0", " ")).strip())
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append((self.term, self.shift, self.row))
            self.row = None


CHEMISTRY_SHIFTS = {"MAÑANA": "morning", "TARDE": "afternoon", "NOCHE": "evening"}


def chemistry_entries():
    parser = Chemistry()
    parser.feed(open(f"{SRC}/frba-quimica-general-horarios-2026-12-04.html", encoding="utf-8").read())
    entries = {}
    for term, shift, cells in parser.rows:
        if term != "1ER" or cells[0] == "PROFESOR" or len(cells) < 9:
            continue
        professor, course, cycle = cells[0], cells[1], cells[2]
        division = re.sub(r"\s+", "", course)
        slots = []
        for day, cell in zip(DAYS, cells[3:9]):
            if not cell:
                continue
            m = re.fullmatch(r"(\d)/(\d)", cell)
            if not m:
                sys.exit(f"Química {division}: cannot read the cell {cell!r}")
            slots.append({"day": day, "modules": list(range(int(m.group(1)), int(m.group(2)) + 1))})
        if cycle not in ("ANUAL", "CUATR"):
            sys.exit(f"Química {division}: unknown cycle {cycle!r}")
        if division in entries:
            sys.exit(f"Química: {division} listed twice")
        entry = {
            "subjectId": "quimica-general",
            "division": division,
            "shifts": [CHEMISTRY_SHIFTS[shift]],
            "modality": "annual" if cycle == "ANUAL" else "semester",
            "slots": slots,
            "sheetCode": "95-1407",
            "sheetName": "QUÍMICA GENERAL",
        }
        if professor.rstrip().endswith("*"):
            entry["note"] = VIRTUAL_NOTE
        entries[division] = entry
    print(f"quimica-general: {len(entries)} divisions", file=sys.stderr)
    return sorted(entries.values(), key=lambda e: e["division"])


def main():
    data = json.load(open(SCHEDULE, encoding="utf-8"))
    mine = {s[0] for s in SHEETS} | {"quimica-general"}
    kept = [e for e in data["entries"] if e["subjectId"] not in mine]
    data["entries"] = kept + chemistry_entries() + sheet_entries()
    with open(SCHEDULE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
