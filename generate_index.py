#!/usr/bin/env python3
"""
generate_index.py
=================
Scans data/info/ for *.json files and (re)writes data/info/index.json.

Run this script from the project root whenever you:
  - Add a new language file  (e.g. data/info/gorani.json)
  - Remove a language file
  - Rename a language file

Usage:
    python3 generate_index.py

The website's data loader (js/data.js) fetches index.json first, then
fetches all listed language files in parallel — so it never needs to
know individual filenames in advance.
"""

import json
import pathlib
import sys

INFO_DIR = pathlib.Path(__file__).parent / 'data' / 'info'
INDEX    = INFO_DIR / 'index.json'

def main():
    if not INFO_DIR.is_dir():
        sys.exit(f'Error: directory not found: {INFO_DIR}')

    ids = sorted(
        f.stem
        for f in INFO_DIR.glob('*.json')
        if f.stem != 'index'          # never include the index itself
    )

    if not ids:
        sys.exit(f'Error: no *.json files found in {INFO_DIR}')

    with open(INDEX, 'w', encoding='utf-8') as fh:
        json.dump(ids, fh, indent=2)
        fh.write('\n')

    print(f'Wrote {INDEX}')
    print(f'  {len(ids)} language(s): {", ".join(ids)}')

if __name__ == '__main__':
    main()
