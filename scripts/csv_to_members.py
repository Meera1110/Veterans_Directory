"""Convert Mem_No_Email_ID.csv to members.json for client-side login."""
import csv
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
CSV_PATH = BASE / "Mem_No_Email_ID.csv"
OUT = BASE / "members.json"


def normalize_email(raw):
    if not raw:
        return ""
    email = raw.strip().lower()
    email = email.replace(" ", "")
    email = re.sub(r",com$", ".com", email)
    email = re.sub(r",co\.in$", ".co.in", email)
    if "@" not in email:
        return ""
    return email


def main():
    members = {}
    skipped = 0

    with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        for row in reader:
            if not row:
                continue
            mem_no = str(row[0]).strip()
            email_raw = row[1] if len(row) > 1 else ""
            if len(row) > 2 and row[2].strip():
                email_raw = f"{email_raw},{row[2]}"
            email = normalize_email(email_raw)
            if not mem_no or not email:
                skipped += 1
                continue
            members[email] = mem_no

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"members": members}, f, ensure_ascii=False, indent=2)

    print(f"Wrote {len(members)} members to {OUT.name} (skipped {skipped})")


if __name__ == "__main__":
    main()
