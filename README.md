# FluxMotion

A small, framework-agnostic TypeScript animation engine with React and Vue adapters. It uses `requestAnimationFrame`, compositor-friendly transforms, spring motion, pointer gestures, and scroll progress without a runtime dependency in the core.

## Install

```bash
npm install fluxmotion
```

## Quick start

```ts
import { animate } from 'fluxmotion';

const controls = animate(element, { x: 100, opacity: 1 }, {
  type: 'spring', stiffness: 180, damping: 20,
  onComplete: () => console.log('done')
});
await controls.finished;
```

```tsx
import { Motion } from 'fluxmotion/react';
<Motion initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .4 }} />
```

```vue
<script setup lang="ts">import { Motion } from 'fluxmotion/vue'</script>
<template><Motion :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" /></template>
```

## Design notes

- The core has no React or Vue dependency and is safe to import during SSR; DOM work begins only when an element is passed to an imperative API or a mounted component.
- Transform values are composed into a single `transform`, avoiding layout-triggering `left`/`top` writes for common motion.
- `prefers-reduced-motion` integration, richer layout projection, pinch gestures, and production browser benchmarks are the next hardening pass.

## Development

```bash
npm test
npm run typecheck
npm run build
```

## Roadmap

1. **MVP:** core tween/spring engine, transform composition, React/Vue/plain JS adapters, pointer drag, scroll progress, tests.
2. **1.0:** reduced-motion policy, variants/sequences, constraints and inertia, SSR/browser integration tests, layout projection, package size CI.
3. **Future:** shared layout transitions, timeline devtools, WAAPI backend, pinch/rotate gestures, server-rendered motion hints.

## Trade-offs

This initial release favors a tiny implementation over a complete layout projection system. It supports numeric and unit values, while arbitrary color interpolation and complex CSS shorthands are intentionally deferred. Gesture constraints and inertia are planned for 1.0 rather than hidden behind an incomplete abstraction.

## License

MIT.
