import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import lock from "../package-lock.json" with { type: "json" };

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
      ...["react", "react-dom", "@types/react"].map(
        (name) => `${name}@${lock.packages[`node_modules/${name}`].version}`,
      ),
      process.argv[2] || join(cwd, pkg.split("/").pop()),
    ],
    { cwd, stdio: "inherit" },
  );
  writeFileSync(
    join(cwd, "app.mjs"),
    `
import {createElement as h} from 'react'
import {renderToString} from 'react-dom/server'
import {useDraggable} from 'dndion'
function Example(){const {attributes,listeners}=useDraggable({id:'demo'});return h('div',{...attributes,...listeners},'Hello')}
if(!renderToString(h(Example)).includes('Hello'))throw Error('Render failed')

`,
  );
  execFileSync(process.execPath, ["app.mjs"], { cwd, stdio: "inherit" });
  writeFileSync(
    join(cwd, "consumer.mts"),
    `import { useDraggable, type DraggableOptions } from "dndion";
const options: DraggableOptions<string> = { id: "demo" };
const dragging: boolean = useDraggable(options).isDragging;
`,
  );
  execFileSync(
    process.execPath,
    [
      resolve("node_modules/typescript/bin/tsc"),
      "--noEmit",
      "--strict",
      "--module",
      "nodenext",
      "consumer.mts",
    ],
    { cwd, stdio: "inherit" },
  );
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
