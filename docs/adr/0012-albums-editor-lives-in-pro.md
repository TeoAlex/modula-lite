# Albums editor source lives in Pro

The Albums editor React app is a Pro-only product surface. Its source, webpack, enqueue, and album schema codegen live in modula-pro. This repo keeps Shared UI, gallery-shared, and shared-styles for Pro to compile against; it does not ship or rebuild the Albums editor. See Pro ADR 0002.

Considered: keep a lite copy so WordPress.org still served the bundle. Rejected on the 3.0 train — Pro and lite ship together, and a second copy would drift.
