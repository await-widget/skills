---
name: await-widget
description: Develop and review user-authored widgets with Await's public TSX runtime and CLI. Use for Await widget projects, layout, timelines, button intents, panels, resources, type checks, sync, build errors, and previews.
metadata:
  version: "1.0.9"
---

## Install the Skill

These docs accompany the `await-widget` skill for building Await widgets with an AI coding agent. Install the skill before getting started:

```bash
npx skills add await-widget/skills
```

## Update on Use

Await evolves with the iOS app. For installs managed by `npx skills`, run the matching update once at the start of every invocation, before working on the widget.

- Global install: `npx skills update await-widget -g`
- Project install: `npx skills update await-widget -p` from the project root

Re-read this installed `SKILL.md` after the command and use the refreshed instructions for this invocation. If the check fails or finds no matching installation, report that the version is unverified. Check the project's installed runtime declarations before relying on new APIs.

## Routing

Resolve these paths from this skill directory. Open the guide relevant to the task.

- New widget or workspace → `docs-source/guides/create-a-widget.md`
- Size, layout, legibility or rendering → `docs-source/guides/design.md`
- Scheduled updates and async data → `docs-source/guides/timeline.md`
- Tap actions and persistent state → `docs-source/guides/widget-button.md`
- Editable panel controls → `docs-source/guides/panels.md`
- Images, SVG and audio → `docs-source/guides/resources.md`
- Sync, build errors, logs or preview capture → `docs-source/guides/connection.md`

See `examples/Flip Album/` for full-color images, `examples/2048/` for button-driven state, and `examples/Dose Counter/` for local images and audio.

## Overview

Await uses TSX with SwiftUI-style naming. Register `widget(entry)` with `Await.define` to render the requested entry. Add `widgetTimeline(context)` only when scheduled entries or asynchronous preparation are needed. It returns a timeline containing dated entries. iOS controls refresh timing.

## Core Rules

* In the **Glass** container, iOS always sets `entry.colorScheme` to `'dark'`, so choose **Transparent** to follow the system appearance.
* Omit `autoAccented` from `Await.define` by default. In accented rendering mode, Await automatically applies a tint treatment to the whole widget. Examples such as Flip Album set `autoAccented: false` to disable that treatment and use `<Image accented='fullColor' … />` to preserve the original colors of selected images. Use this combination when the design calls for those images to stay in full color in accented mode.
* All available APIs and types are defined in `node_modules/@await-widget/runtime/types/*.d.ts`. Treat these files as the source of truth. Do not use any APIs or features outside these declarations, including the HTML DOM, browser and Node APIs (including `fetch`), CSS, or React-style hooks and state.
* TSX components are imported from the `await` module (e.g. `import {Text, ZStack} from 'await';`). Component, prop, modifier definitions live in `node_modules/@await-widget/runtime/types/await.d.ts`.
* Bridge APIs are host-provided globals (`Await`, `AwaitStore`, `AwaitNetwork`, `AwaitMusic`, etc.). Use them directly; do not import them. Their signatures live in `node_modules/@await-widget/runtime/types/bridge.d.ts`.
* Component attributes are either init attributes or modifiers. Modifiers can be repeated on the same component, and their order matters—just like SwiftUI modifiers. When a TSX element needs the same modifier more than once, append a unique suffix (for example `frame_` or `frame_1`) to the attribute name to avoid TSX syntax errors.
* Keep widget view trees minimal: no extra views, nesting, or timeline entries beyond what is needed. iOS widgets run under tight memory limits. Widget cost is roughly proportional to `timeline entries * view tree node count`, so prefer a single timeline entry unless the widget must display visibly different states over time.
