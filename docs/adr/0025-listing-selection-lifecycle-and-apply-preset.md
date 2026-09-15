# Listing selection for lifecycle bulk and Apply preset

The gallery listing restores checkbox **listing selection** (current page only) so users can bulk Move to trash / Restore / Delete permanently, and — when Defaults is entitled — **Apply preset (listing)** to homogeneous gallery or album selections. Selection is additive: listing row actions (⋮) and listing row hover actions stay. Apply uses the same v2 overwrite semantics as the editor (not classic flat merge); Pro Defaults injects Apply UI and APIs into the Lite-owned listing shell.

Row checkboxes accumulate multi-select across galleries and albums on the current page (mixed selection is allowed from row checks, not only from header select-all **All**). Header select-all behaviour is unchanged: empty + mixed opens a Galleries / Albums / All chooser; empty + homogeneous selects that type; non-empty clears. Apply preset stays homogeneous — on a mixed live selection it is shown disabled, not runnable; lifecycle bulk still runs on mixed.

Rejected: DataViews bulk footer as product chrome, cross-page select-all in v1, Apply on trash or on hover, multi-select Bulk Editor (listing) (still per ADR 0024), and gating checkboxes behind Defaults entitlement.

**Revised 2026-09-15:** previously rejected mixed selection via individual row checks (type lock, first type wins). Product now allows mixed from row checkboxes; header path stays as shipped.
