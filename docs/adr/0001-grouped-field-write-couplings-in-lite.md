# Grouped field write couplings stay in Lite

Proofing UI and other extension shells load from Pro via `window.modula.*` slots, but field couplings on a grouped field write (captions, proofing min/max, loading, social, coerce) live in Lite and run when Pro reuses host `SchemaFieldRow`.

v1 does not add a Pro write-handler registry: today’s extensions do not register side effects on the write path, and opening that seam would expand scope without a current caller. Pro may call the host-exported `applyGroupedFieldWrite` / `resetGroupedFieldWrite` later; ad-hoc Pro `setFieldValue` sites are not migrated in the first cutover.
