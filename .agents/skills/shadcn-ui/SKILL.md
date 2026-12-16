---
name: shadcn-ui
description: Add accessible shadcn/ui primitives without introducing unnecessary abstraction.
---

## Instructions

- Confirm a primitive is needed before adding it; do not scaffold the full catalog.
- Inspect the current shadcn/ui and Tailwind setup before generating a component.
- Keep components in the established source boundary and use the project `cn`
  utility when one exists.
- Preserve keyboard behavior, focus visibility, ARIA semantics, and reduced motion.
- Keep generated component code understandable and adapt tokens rather than
  hardcoding a separate visual system.
- Verify the component in both themes and at mobile widths.
