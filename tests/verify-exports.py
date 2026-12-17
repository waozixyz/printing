#!/usr/bin/env python3
"""Check the real three-part December fixture without opening a display."""
from datetime import date, timedelta
from pathlib import Path
import re
import subprocess
import sys

root = Path(sys.argv[1])
files = sorted(root.glob("part_*/*.pdf"))
assert len(files) == 9, "Expected cover/fronts/backs for each of three parts"
texts = []
for path in files:
    info = subprocess.check_output(["pdfinfo", str(path)], text=True)
    match = re.search(r"Page size:\s+([\d.]+) x ([\d.]+)", info)
    assert match, (path, info)
    dimensions = sorted(map(float, match.groups()))
    assert abs(dimensions[0] - 595.276) < 1 and abs(dimensions[1] - 841.89) < 1, path
    texts.append(subprocess.check_output(["pdftotext", str(path), "-"], text=True))
text = "\n".join(texts)
labels = re.findall(r"(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s*(\d{4}-\d{2}-\d{2})", text)
expected = {str(date(2026, 12, 18) + timedelta(days=day)) for day in range(14)}
assert len(labels) == 14 and {day for _, day in labels} == expected, labels
for weekday, day in labels:
    assert date.fromisoformat(day).strftime("%A") == weekday, (weekday, day)
assert len(re.findall(r"\bRead\b", text)) == 14
assert len(re.findall(r"\bWalk\b", text)) == 14
print("PASS: nine A4 PDFs, fourteen exact dates and weekdays, all habit names")
