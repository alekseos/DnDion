import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { useDraggable } from "../dist/index.js";
import "./style.css";
const records = [
  "Solar Tide",
  "After Hours",
  "Orbit Club",
  "Field Notes",
  "Blue Static",
  "Peach Radio",
];
const zones = ["Collection", "On deck", "Favorites"];
const initial = [0, 0, 0, 1, 1, 2];
function Record({ id, report, drop }) {
  const [offset, set] = useState(null);
  function move(e) {
    set(e.delta);
    report(e);
  }
  const { attributes, listeners, isDragging } = useDraggable({
    id,
    onDragStart: move,
    onDragMove: move,
    onDragEnd: (e) => {
      set(null);
      drop(e);
    },
    onDragCancel: () => {
      set(null);
      report(null);
    },
  });
  return (
    <div className="slot">
      <div
        {...attributes}
        {...listeners}
        aria-describedby="help"
        className="record"
        style={
          isDragging && offset
            ? {
                transform: "translate(" + offset.x + "px," + offset.y + "px)",
                zIndex: 3,
              }
            : undefined
        }
      >
        <div className={"cover c" + id} aria-hidden>
          <i />
        </div>
        <div>
          <strong>{records[id]}</strong>
          <small>
            {["Disco", "Ambient", "House", "Folk", "Jazz", "Soul"][id]} ·{" "}
            {2026 - id * 3}
          </small>
        </div>
        <b aria-hidden>⠿</b>
      </div>
    </div>
  );
}
function App() {
  const [places, set] = useState(initial),
    [drag, report] = useState(null),
    [notice, say] = useState("");
  function drop({ id, overId }) {
    report(null);
    if (overId === null) {
      say("Outside a crate. Returned to origin.");
      return;
    }
    set(places.map((p, i) => (i === id ? Number(overId) : p)));
    say(records[id] + " in " + zones[overId]);
    requestAnimationFrame(() =>
      document.querySelectorAll(".record").forEach((el) => {
        if (el.querySelector("strong").textContent === records[id])
          el.focus({ preventScroll: true });
      }),
    );
  }
  return (
    <>
      <header>
        <nav>
          <span className="logo">✳</span>DnDion<code>v0.2.0</code>
          <a href="https://github.com/alekseos/DnDion">GitHub ↗</a>
        </nav>
      </header>
      <main>
        <section>
          <div>
            <label>DRAG & DROP PLAYGROUND</label>
            <h1>Record crates</h1>
          </div>
          <button
            onClick={() => {
              set(initial);
              say("Collection reset");
            }}
          >
            ↺ &nbsp;Reset
          </button>
        </section>
        <p id="help">
          Drag records between crates. On touch, hold first. Use Space to pick
          up or drop, arrows to move, and Esc to cancel.
        </p>
        <article>
          {zones.map((name, i) => (
            <div
              key={i}
              data-dnd-drop={i}
              className={drag?.overId === String(i) ? "over" : ""}
            >
              <h2>
                <i />
                {name}
                <em>{places.filter((p) => p === i).length}</em>
              </h2>
              {places.map((p, id) =>
                p === i ? (
                  <Record key={id} id={id} report={report} drop={drop} />
                ) : null,
              )}
              <div className="target">Drop here</div>
            </div>
          ))}
        </article>
        <footer role="status">
          {drag
            ? records[drag.id] +
              " → " +
              (zones[drag.overId] ?? "Outside crates")
            : notice || "6 records · 3 crates"}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
