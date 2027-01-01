import React, { useRef, useState } from "react";
import { useDraggable } from "../src";
import "../demo/style.css";
import "./crates.css";

const records = [
  ["Solar Tide", "Disco", 2026],
  ["After Hours", "Ambient", 2023],
  ["Orbit Club", "House", 2020],
  ["Field Notes", "Folk", 2017],
];

function Record({ id, drag, move, finish, focusAfterDrop }) {
  const { attributes, listeners, isDragging } = useDraggable({
    id,
    onDragStart: move,
    onDragMove: move,
    onDragEnd: (event) => finish(event, "onDragEnd"),
    onDragCancel: (event) => finish(event, "onDragCancel"),
  });

  const [title, genre, year] = records[id];
  return (
    <div className="slot">
      <div
        {...attributes}
        {...listeners}
        ref={(node) => {
          if (node && focusAfterDrop.current === id) {
            node.focus({ preventScroll: true });
            focusAfterDrop.current = null;
          }
        }}
        aria-describedby="help"
        className="record"
        style={
          isDragging && drag
            ? {
                transform: `translate(${drag.delta.x}px, ${drag.delta.y}px)`,
                zIndex: 1,
              }
            : undefined
        }
      >
        <div className="sleeve" aria-hidden="true">
          <div className={`cover c${id}`} />
        </div>
        <div>
          <strong>{title}</strong>
          <small>
            {genre} · {year}
          </small>
        </div>
        <b aria-hidden="true">⠿</b>
      </div>
    </div>
  );
}

function Crates({ title, hint, zones, initial, showCounts }) {
  const [places, setPlaces] = useState(initial);
  const [drag, move] = useState(null);
  const [notice, setNotice] = useState("Ready to drag");
  const [counts, setCounts] = useState({ onDragEnd: 0, onDragCancel: 0 });
  const focusAfterDrop = useRef(null);

  function finish({ id, overId }, action) {
    move(null);
    setCounts({ ...counts, [action]: counts[action] + 1 });
    const name = records[id][0];
    if (action === "onDragCancel") {
      setNotice(`Cancelled. ${name} stayed in ${places[id]}.`);
    } else if (!zones.includes(overId)) {
      setNotice(`Outside crates. ${name} returned to ${places[id]}.`);
    } else {
      focusAfterDrop.current = id;
      setPlaces({ ...places, [id]: overId });
      setNotice(`${name} in ${overId}.`);
    }
  }

  return (
    <main className="crates">
      <nav>
        <span className="logo" aria-hidden="true">
          ✳
        </span>
        DnDion
        <code>useDraggable</code>
        <button
          onClick={() => {
            setPlaces(initial);
            setNotice("Ready to drag");
            setCounts({ onDragEnd: 0, onDragCancel: 0 });
          }}
        >
          ↺ Reset
        </button>
      </nav>
      <h1>{title}</h1>
      <p id="help">
        {hint} On touch, hold first. Use Space to pick up or drop, arrows to
        move and Esc to cancel.
      </p>
      <article style={{ "--zones": zones.length }}>
        {zones.map((zone) => {
          const ids = Object.keys(places).filter((id) => places[id] === zone);
          return (
            <div
              key={zone}
              data-dnd-drop={zone}
              className={drag?.overId === zone ? "over" : ""}
            >
              <h2>
                <i />
                {zone}
                <em>{ids.length}</em>
              </h2>
              {ids.map((id) => (
                <Record
                  key={id}
                  id={id}
                  drag={drag}
                  move={move}
                  finish={finish}
                  focusAfterDrop={focusAfterDrop}
                />
              ))}
              {!ids.length && <div className="target">Drop here</div>}
            </div>
          );
        })}
      </article>
      <footer role="status">
        {drag
          ? `${records[drag.id][0]} → ${drag.overId ?? "Outside crates"}`
          : notice}
        {showCounts && (
          <p>
            <code>onDragCancel · {counts.onDragCancel}</code>
            <code>onDragEnd · {counts.onDragEnd}</code>
          </p>
        )}
      </footer>
    </main>
  );
}

export default {
  title: "DnDion/useDraggable",
  component: Crates,
  parameters: { layout: "fullscreen" },
};

export const MoveARecord = {
  args: {
    title: "Move a record",
    hint: "Drag Solar Tide from Collection to On deck.",
    zones: ["Collection", "On deck"],
    initial: { 0: "Collection" },
  },
};

export const DropZones = {
  args: {
    title: "Drop zones",
    hint: "Follow the highlighted crate. Release outside all three to return the record.",
    zones: ["Collection", "On deck", "Favorites"],
    initial: { 0: "Collection", 1: "On deck", 2: "Favorites", 3: "Collection" },
  },
};

export const CancelADrag = {
  args: {
    title: "Cancel a drag",
    showCounts: true,
    hint: "Move After Hours over Favorites, then press Esc or touch with a second finger. Watch which callback fires.",
    zones: ["Collection", "Favorites"],
    initial: { 1: "Collection", 2: "Favorites" },
  },
};
