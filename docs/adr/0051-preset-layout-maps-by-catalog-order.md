# A Freeform Preset layout maps by catalog order, onto existing items only

Presets used to carry settings but never Freeform placements, because placements are keyed by gallery-local occurrence identities that mean nothing in another gallery. QA (modula-pro#924) expected a Freeform preset to keep its hand-made arrangement. A Freeform Preset now carries a **Preset layout**: its placements as ordered slots with no identity. Applying it gives slot N to the target's Nth item in catalog order and replaces the target's own arrangement, matching how Apply preset replaces settings. Extra items take the initial layout and extra slots are dropped. A gallery with no items, a preset with no placements, or a non-Freeform preset leaves the layout unchanged.

Considered: keep unused slots on the gallery as open slots, so images added later (the "create from preset, then add images" flow) land in them. Rejected for now. It needs a new stored field, the same slot-taking rule in both Freeform placers (the PHP write-time reconcile and the shared JS composition used by the editor and the frontend), and slot consumption folded into the editor's undo/redo step. That's roughly three times the work, for a flow the user can cover by applying the preset again after adding images. If this is revisited, add the open slots on top of this rule, so the mapping stays the same.

Decided 2026-10-22.
