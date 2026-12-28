#!/bin/bash
set -e
cd "$(dirname "$0")"
umask 077
studio="$HOME/.studio-worklog"
mkdir -p "$studio"
if [ ! -x "$studio/env/bin/python" ]; then python3 -m venv "$studio/env"; fi
"$studio/env/bin/python" -m pip install -r requirements.txt
"$studio/env/bin/python" reader.py
