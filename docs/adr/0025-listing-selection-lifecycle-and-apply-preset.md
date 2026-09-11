# Listing selection for lifecycle bulk and Apply preset

The gallery listing restores checkbox **listing selection** (current page only) so users can bulk Move to trash / Restore / Delete permanently, and — when Defaults is entitled — **Apply preset (listing)** to homogeneous gallery or album selections. Selection is additive: listing row actions (⋮) and listing row hover actions stay. Apply uses the same v2 overwrite semantics as the editor (not classic flat merge); Pro Defaults injects Apply UI and APIs into the Lite-owned listing shell.

Row checks stay type-locked (first type wins). Mixed gallery+album selection is allowed only via header select-all **All**, and only so lifecycle bulk can run on the page; Apply preset stays homogeneous — on a mixed live selection it is shown disabled, not runnable. Header select-all is always shown: empty + mixed opens a Galleries / Albums / All chooser; empty + homogeneous selects that type; non-empty clears.

Rejected: DataViews bulk footer as product chrome, cross-page select-all in v1, mixed selection via individual row checks, Apply on trash or on hover, multi-select Bulk Editor (listing) (still per ADR 0024), and gating checkboxes behind Defaults entitlement.
