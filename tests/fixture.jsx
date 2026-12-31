import React from "react";
import { createRoot } from "react-dom/client";
import { DnDItem, DnDCanvas } from "../dist/index.js";
window.commits = [];
function Example() {
  const [rect, set] = React.useState({
    x: 100,
    y: 100,
    width: 240,
    height: 160,
  });
  window.rect = rect;
  return (
    <DnDCanvas zoom={1.5} style={{ width: 1200, height: 1000 }}>
      <DnDItem
        selected
        id="Box"
        rect={rect}
        onChange={set}
        onCommit={(r) => commits.push(r)}
      >
        <input />
        <button onClick={() => (window.clicked = true)}>Test</button>
      </DnDItem>
    </DnDCanvas>
  );
}
createRoot(document.querySelector("#root")).render(<Example />);
