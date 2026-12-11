#!/usr/bin/env python3
import json
import subprocess
import sys


def run(command):
    completed = subprocess.run(command, capture_output=True, text=True)
    output = f"{completed.stdout}{completed.stderr}"
    return completed.returncode, output


biome_status, biome_out = run(["pnpm", "exec", "biome", "check"])
scan_status, scan_out = run(["pnpm", "exec", "ast-grep", "scan"])

if biome_status == 0 and scan_status == 0:
    print("{}")
    sys.exit(0)

message = (
    "Architecture checks failed. Fix the reported issues. "
    "Do not run biome check --write.\n\n"
    f"--- biome check ---\n{biome_out}\n"
    f"--- ast-grep scan ---\n{scan_out}"
)
print(json.dumps({"followup_message": message}))
sys.exit(0)
