#!/usr/bin/env python3
import csv
import math
import sys
from dataclasses import dataclass, field
from pathlib import Path

# Output follows unix diff: only differences are printed, matching rows print nothing,
# a clean run prints nothing at all, and the exit code is 0 clean / 1 differences / 2 bad input.

# Edit this list: 2 to 12 csv files, looked up next to this script.
CSV_FILES = [
    "swe_atlas_bench.csv",
    "swe_atlas_bench_est.csv",
    "trivia_bench.csv",
    "adev_bench.csv",
    "birth_bench.csv",
    "cost_data.csv",
    "tbs01_bench.csv",
    "amaze_bench.csv",
]




# Rows that sit in every file with a score print nothing. Set True to also list rows whose
# score differs between files, which is what you want for two snapshots of one benchmark.
REPORT_SCORE_DIFFS = False

HERE = Path(__file__).resolve().parent
REPORT_PATH = HERE / "bench_sync_report.txt"
MIN_FILES = 2
MAX_FILES = 12
TOLERANCE = 1e-9
TAG_WIDTH = 11

# A row key is the first three columns: (date, model, provider). Column 4 is the score.
# A first line built only from these words is treated as a header and skipped.
HEADER_WORDS = {"date", "model", "provider", "score", "value", "benchmark", "run", "metric"}


@dataclass
class Row:
    line_no: int
    raw: str
    value: float


@dataclass
class Sheet:
    name: str
    exists: bool
    rows: dict = field(default_factory=dict)
    junk: list = field(default_factory=list)


def parse_number(text):
    try:
        value = float(text)
    except ValueError:
        return math.nan
    return value if math.isfinite(value) else math.nan


def blank_reason(text):
    if not text:
        return "empty"
    try:
        float(text)
    except ValueError:
        return "not a number"
    return "not finite"


def number_text(value):
    # 12 significant digits keeps scores like 93.3333333333 while printing 59 as "59".
    return f"{value:.12g}"


def load(name):
    path = HERE / name
    sheet = Sheet(name=name, exists=path.exists())
    if not sheet.exists:
        return sheet
    seen_data = False
    with path.open(newline="", encoding="utf-8", errors="replace") as handle:
        reader = csv.reader(handle)
        for cells in reader:
            cells = [cell.strip() for cell in cells]
            if not any(cells):
                continue
            if not seen_data and all(cell.lower() in HEADER_WORDS for cell in cells if cell):
                seen_data = True
                continue
            # Hand-edited result files often carry comments or scratch lines; report them, do not parse them.
            if len(cells) != 4 or cells[0].startswith("#"):
                sheet.junk.append(reader.line_num)
                continue
            seen_data = True
            key = tuple(cells[:3])
            sheet.rows.setdefault(key, []).append(Row(reader.line_num, cells[3], parse_number(cells[3])))
    return sheet


def all_keys(sheets):
    keys = set()
    for sheet in sheets:
        keys.update(sheet.rows)
    return keys


def first_value(sheet, key):
    for row in sheet.rows.get(key, []):
        if not math.isnan(row.value):
            return row.value
    return None


def other_dates(sheet, key):
    return sorted({k[0] for k in sheet.rows if k[1] == key[1] and k[2] == key[2]})


def missing_entries(sheets):
    entries = []
    for key in all_keys(sheets):
        lack = [sheet for sheet in sheets if key not in sheet.rows]
        if not lack:
            continue
        detail = "missing from " + ", ".join(sheet.name for sheet in lack)
        hints = []
        for sheet in lack:
            dates = other_dates(sheet, key)
            if dates:
                hints.append(f"[{sheet.name}: {', '.join(dates)}]")
        if hints:
            detail += "  " + " ".join(hints)
        entries.append((1, "missing", key, detail))
    return entries


def diff_entries(sheets):
    entries = []
    for key in all_keys(sheets):
        values = [(sheet.name, first_value(sheet, key)) for sheet in sheets]
        numbers = [(name, value) for name, value in values if value is not None]
        if len(numbers) < 2:
            continue
        if max(value for _, value in numbers) - min(value for _, value in numbers) <= TOLERANCE:
            continue
        detail = "  ".join(f"{name}={number_text(value)}" for name, value in numbers)
        entries.append((4, "differs", key, detail))
    return entries


def blank_entries(sheets):
    entries = []
    for sheet in sheets:
        for key, rows in sheet.rows.items():
            for row in rows:
                if not math.isnan(row.value):
                    continue
                detail = f"{sheet.name} line {row.line_no}  {blank_reason(row.raw)}"
                seen = [f"{other.name}={number_text(value)}" for other in sheets for value in [first_value(other, key)] if value is not None]
                if seen:
                    detail += "  seen as " + ", ".join(seen)
                entries.append((3, "no score", key, detail))
    return entries


def duplicate_entries(sheets):
    entries = []
    for sheet in sheets:
        for key, rows in sheet.rows.items():
            if len(rows) > 1:
                detail = f"{sheet.name} lines " + ", ".join(str(row.line_no) for row in rows)
                entries.append((2, "duplicate", key, detail))
    return entries


def key_widths(keys):
    w_date = max([len(key[0]) for key in keys] + [10])
    w_model = max([len(key[1]) for key in keys] + [5])
    w_provider = max([len(key[2]) for key in keys] + [8])
    return w_date, w_model, w_provider


def build_report(sheets):
    lines = [f"{'no file':<{TAG_WIDTH}}{sheet.name} (not found)" for sheet in sheets if not sheet.exists]
    entries = missing_entries(sheets) + duplicate_entries(sheets) + blank_entries(sheets)
    if REPORT_SCORE_DIFFS:
        entries += diff_entries(sheets)
    entries.sort(key=lambda entry: (entry[0], entry[2][1].lower(), entry[2][2].lower(), entry[2][0]))

    w_date, w_model, w_provider = key_widths([entry[2] for entry in entries])
    for _, tag, key, detail in entries:
        lines.append(f"{tag:<{TAG_WIDTH}}{key[0]:<{w_date}}  {key[1]:<{w_model}}  {key[2]:<{w_provider}}  {detail}")

    for sheet in sheets:
        if sheet.junk:
            lines.append(f"{'skipped':<{TAG_WIDTH}}{sheet.name}: {len(sheet.junk)} line(s), first at {sheet.junk[0]}")
    return [line.rstrip() for line in lines]


def file_names():
    names = list(dict.fromkeys(name.strip() for name in CSV_FILES if name.strip()))
    if len(names) < MIN_FILES or len(names) > MAX_FILES:
        print(f"CSV_FILES must list between {MIN_FILES} and {MAX_FILES} csv files, found {len(names)}.")
        return None
    return names


def main():
    names = file_names()
    if names is None:
        sys.exit(2)
    lines = build_report([load(name) for name in names])
    text = "".join(line + "\n" for line in lines)
    REPORT_PATH.write_text(text, encoding="utf-8")
    if text:
        print(text, end="")
    sys.exit(1 if lines else 0)


if __name__ == "__main__":
    main()
