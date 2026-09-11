# Gallery item file URL is resolved from the attachment, not stored on the gallery item

A gallery item's identity is the attachment `id`. The **gallery item file URL** lives on the attachment and is resolved at read (visitor page slice, or the full preview catalog in the Gallery editor). `modula-images` must not persist a file URL snapshot, and offload must not rewrite gallery rows: Library offload / Folder offload keep the same `id` and Folders rewrites attachment URL APIs (including `image_downsize`). Stale `url` copies already in meta are ignored and stripped on the next gallery save. Classic galleries stay out of this contract.

The Gallery editor still hydrates the whole preview catalog (preview page dividers are not pages). Visitor pagination hydrates only the current page. Batch-priming attachment meta and editor paging are separate from this decision.

**Considered options:** persist `url` on each gallery item and hook Folders to rewrite every gallery on offload (no attachment→gallery index; Folder offload becomes O(attachments × galleries); classic rows do not even store `url`); trust the stored snapshot for display (breaks after offload); page the Gallery editor so it hydrates only 12 items (rejected: the preview catalog shows every gallery item).
