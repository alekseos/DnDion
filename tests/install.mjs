import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const cwd = mkdtempSync(join(tmpdir(), "dndion-"));
try {
  const pkg =
    process.argv[2] ||
    resolve(
      execFileSync("npm", ["pack", "--silent", "--pack-destination", cwd], {
        encoding: "utf8",
      })
        .trim()
        .split("/")
        .pop(),
    );
  writeFileSync(join(cwd, "package.json"), '{"private":true,"type":"module"}');
  execFileSync(
    "npm",
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "react@18",
      "react-dom@18",
      process.argv[2] || join(cwd, pkg.split("/").pop()),
    ],
    { cwd, stdio: "inherit" },
  );
  writeFileSync(
    join(cwd, "app.mjs"),
    `
import {createElement as h} from 'react'
import {renderToString} from 'react-dom/server'
import {DnDCanvas,DnDItem} from 'dndion'
if(!renderToString(h(DnDCanvas,null,h(DnDItem,{id:'example',rect:{x:1,y:2,width:50,height:50},onChange(){}},'Hello'))).includes('Hello'))throw Error('Render failed')
`,
  );
  execFileSync(process.execPath, ["app.mjs"], { cwd, stdio: "inherit" });
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
