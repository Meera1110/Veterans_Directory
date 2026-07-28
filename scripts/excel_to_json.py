"""Convert Hello Veterans Excel directories to veterans.json."""
import json
import re
from collections import Counter
from pathlib import Path

import openpyxl

BASE = Path(__file__).resolve().parents[1]
INPUT_DIR = BASE / "Input" / "Veterans Directory" / "Veterans Directory"
OUT = BASE / "veterans.json"

FILES = {
    "Army": INPUT_DIR / "Hello_Veterans_Full_Directory_Army.xlsx",
    "Navy": INPUT_DIR / "Hello_Veterans_Full_Directory_Navy.xlsx",
    "Air Force": INPUT_DIR / "Hello_Veterans_Full_Directory_AirForce.xlsx",
}


def split_phones(val):
    if val is None:
        return []
    s = str(val).strip()
    if not s or s.lower() == "nan":
        return []
    parts = re.split(r"[,;/|]+|\s{2,}", s)
    phones = []
    for p in parts:
        p = p.strip()
        if p and re.search(r"\d", p):
            phones.append(p)
    if not phones and re.search(r"\d", s):
        phones = [s]
    return phones


def norm_header(h):
    if h is None:
        return ""
    return str(h).strip().upper().replace(".", "")


def pincode_str(val):
    if val is None:
        return ""
    if isinstance(val, float):
        if val != val:
            return ""
        return str(int(val))
    if isinstance(val, int):
        return str(val)
    s = str(val).strip()
    compact = s.replace(" ", "")
    m = re.search(r"\b(\d{6})\b", compact)
    if m:
        return m.group(1)
    digits = re.sub(r"\D", "", s)
    return digits[:6] if len(digits) >= 6 else digits


def map_headers(headers):
    idx = {}
    for i, h in enumerate(headers):
        if "NAME" in h and "PHONE" not in h:
            idx["name"] = i
        elif "SERVICE" in h or h == "ARM" or "/ARM" in h:
            idx["service"] = i
        elif "ADDRESS" in h:
            idx["address"] = i
        elif "PHONE" in h:
            idx["phone"] = i
        elif "PIN" in h:
            idx["pincode"] = i
    return idx


def main():
    veterans = []
    for branch, path in FILES.items():
        if not path.exists():
            raise FileNotFoundError(path)
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        ws = wb.active
        rows = ws.iter_rows(values_only=True)
        header = next(rows)
        headers = [norm_header(h) for h in header]
        idx = map_headers(headers)
        print(branch, "headers:", headers, "mapped:", idx)
        count = 0
        for row in rows:
            if not row or all(c is None or str(c).strip() == "" for c in row):
                continue
            name = row[idx.get("name", 0)]
            if name is None or str(name).strip() == "":
                continue
            service = row[idx["service"]] if "service" in idx else ""
            address = row[idx["address"]] if "address" in idx else ""
            phone = row[idx["phone"]] if "phone" in idx else ""
            pin = row[idx["pincode"]] if "pincode" in idx else ""
            veterans.append(
                {
                    "branch": branch,
                    "name": str(name).strip(),
                    "serviceArm": (str(service).strip() if service is not None else ""),
                    "address": (str(address).strip() if address is not None else ""),
                    "phones": split_phones(phone),
                    "pincode": pincode_str(pin),
                }
            )
            count += 1
        print(" ", count, "rows")
        wb.close()

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"veterans": veterans}, f, ensure_ascii=False, indent=2)

    print("TOTAL", len(veterans))
    print(Counter(v["branch"] for v in veterans))
    print("sample:", json.dumps(veterans[0], indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
