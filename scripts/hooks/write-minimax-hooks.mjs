import { mkdirSync, writeFileSync } from "node:fs";

const hooks = {
  enabled: true,
  hooks: {
    Stop: [
      {
        hooks: [
          {
            type: "command",
            command: "scripts/hooks/check.sh minimax",
            timeout: 10,
          },
        ],
      },
    ],
  },
};

mkdirSync(".minimax", { recursive: true });
writeFileSync(".minimax/hooks.json", `${JSON.stringify(hooks, null, 2)}\n`);
