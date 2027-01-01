# DnDion

A single React 18 hook for dragging with a mouse, pen, touch or keyboard. Your app renders feedback and decides what happens on release.

[Try the record crates](https://alekseos.github.io/DnDion/) · [Demo source](demo/main.jsx)

## Quick start

Install a pinned GitHub archive. The repository includes compiled ES modules and declarations. The only peer is React 18.

```sh
npm install https://codeload.github.com/alekseos/DnDion/tar.gz/5aab3e6195c411d040cd01c2469fec13e088629d
```

This pins version 0.2.0.

```jsx
import { useState } from 'react'
import { useDraggable } from 'dndion'

export function Example() {
  const [offset, move] = useState({ x: 0, y: 0 })
  const [message, announce] = useState('Ready')
  const { attributes, listeners, isDragging } = useDraggable({
    id: 'note',
    onDragStart: ({ delta }) => { move(delta); announce('Picked up') },
    onDragMove: ({ delta, overId }) => {
      move(delta)
      announce(overId ?? 'Moving')
    },
    onDragEnd: ({ overId }) => announce(overId ? 'Delivered' : 'Returned'),
    onDragCancel: () => announce('Cancelled')
  })
  return <>
    <div {...attributes} {...listeners} style={{
      width: 100, cursor: 'grab', touchAction: 'none', userSelect: 'none',
      transform: isDragging ? `translate(${offset.x}px,${offset.y}px)` : undefined
    }}>Note</div>
    <div data-dnd-drop="inbox" style={{padding: 40}}>Inbox</div>
    <output>{message}</output>
  </>
}
```

## API

Spread both returned objects onto one focusable element. Use a dedicated handle for complex content. Keep its ID stable during a drag. The hook allows one active gesture at a time.

- `useDraggable({ id, onDragStart?, onDragMove?, onDragEnd?, onDragCancel? })` returns `{ attributes, listeners, isDragging }`. IDs are strings or numbers.
- Each callback receives `{ id, delta: { x, y }, overId }`. Delta is total displacement from pickup in viewport CSS pixels. Start reports zero. Release reports the final displacement even outside a target.
- Give a destination `data-dnd-drop="name"`. The hook checks the original handle center plus displacement, ignoring the handle and its descendants. On movement out of a zone, `overId` becomes null or the next zone name. Use pointer-events none on separate previews. Accept drops in onDragEnd only. Cancel never fires end.
- TypeScript exports include `DragEvent<T>` and `DraggableOptions<T>`.

## Input

Mouse and pen activate after 6 px. Touch requires a 160 ms hold before moving 8 px. Set touch-action none on the handle for reliable capture and leave surrounding space available for scrolling. Dragging suppresses the following click. Native controls, links, editable fields, focusable descendants and `data-no-drag` regions inside the handle skip pickup.

Tab to a handle. Space or Enter picks up and drops. Arrows move 10 px, or 40 with Shift. Escape, pointer cancellation, lost capture, window blur or another pointer cancels. Keyboard focus loss cancels keyboard dragging. Provide visible instructions and a live region for your application.

## Development

Use Node 22.12+ and npm. Run `npm ci`, `npx playwright install chromium --only-shell`, then `npm test`. Tests rebuild the library, exercise desktop and mobile layouts and install a packed copy in a temporary React app. Run `npm run demo` for local development and `npm run site` to refresh the static GitHub Pages files under docs. Run `node tests/install.mjs URL` to check a remote archive.

Pin full commit IDs. During 0.x, minor versions may change the API. Patches preserve it. Review changes, rerun tests and update the pin and lockfile together.

### Storybook

After `npm ci`, run `npm run storybook` and open the URL printed in the terminal.
Try moving a record, crossing drop zones and cancelling a drag. Hold briefly before
moving on touch, or use Space, arrows and Escape on a focused record.

Run `npm run build-storybook` to generate `storybook-static/`. Serve its contents
over HTTP at the root or a subpath ending in `/`, keeping the directory structure.

### Reproduce CI

Use Node.js 22.23.4 and a clean checkout. The demo imports `dist/`, so save the
committed files before `npm test` rebuilds them. If your Linux machine lacks
Chromium's system libraries, add `--with-deps` to the Playwright install command.

```sh
(
  set -e
  npm ci
  npx --no-install prettier --check src demo stories tests .storybook .github/workflows
  npx --no-install playwright install --only-shell chromium
  saved=$(mktemp -d)
  mv dist "$saved/committed-dist"
  npm test
  diff -ru "$saved/committed-dist" dist
  npm run build-storybook
  node --test tests/storybook/check.mjs
)
```

The package test renders and type-checks a consumer of the local tarball. The
Storybook test opens each of the three examples in Chromium and cancels a drag.
