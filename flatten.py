#!/usr/bin/env python3
"""Rebuild folders from flat file names. "src__index.ts" becomes "src/index.ts"."""
import os

root = os.path.dirname(os.path.abspath(__file__))
for name in sorted(os.listdir(root)):
    src = os.path.join(root, name)
    if name == "flatten.py" or "__" not in name or not os.path.isfile(src):
        continue
    target = name.replace("__", "/")
    os.makedirs(os.path.join(root, os.path.dirname(target)), exist_ok=True)
    os.replace(src, os.path.join(root, target))
    print("moved", name, "->", target)
