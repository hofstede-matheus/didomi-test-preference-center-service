#!/usr/bin/env python3
import json
import subprocess
import sys

DIALECTS = {
    "cursor": "followup",
    "grok": "followup",
    "claude": "block",
    "codex": "block",
    "minimax": "block",
}


def run(command):
    try:
        completed = subprocess.run(command, capture_output=True, text=True)
    except FileNotFoundError as error:
        return 1, str(error)
    output = f"{completed.stdout}{completed.stderr}"
    return completed.returncode, output


dialect = sys.argv[1] if len(sys.argv) > 1 else "cursor"
if dialect not in DIALECTS:
    print(f"Unknown hook dialect: {dialect}", file=sys.stderr)
    sys.exit(1)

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
if DIALECTS[dialect] == "followup":
    payload = {"followup_message": message}
else:
    payload = {"decision": "block", "reason": message}
print(json.dumps(payload))
sys.exit(0)
