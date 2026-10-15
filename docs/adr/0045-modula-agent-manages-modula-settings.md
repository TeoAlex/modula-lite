# The Modula agent manages Modula settings and licensed extensions, never WordPress administration

ADR 0041 kept every `manage_options` operation away from the Modula agent, which left an AI connection unable even to read Modula → Settings. Those settings are Modula's own: Standalone, Advanced Shortcodes, Image Licensing, Performance and Watermark. They hold no secrets, and the admin who connects an AI client already has `manage_options`. The agent still must not hold `manage_options` or `activate_plugins`. On WordPress they cover every option of every plugin and the site itself, and nested REST requests inherit the agent's grant during a call. A leaked token would therefore reach far beyond Modula.

The Modula settings and extension abilities check two Modula-owned capabilities instead of `manage_options` directly:
- One to manage Modula settings, used by `modula/read-site-settings` and `modula/update-site-settings`.
- One to toggle Modula extensions, used by `modula/set-extension`.

For people, these capabilities map to `manage_options` (plus `activate_plugins` for extensions), so wp-admin behaves as before. The Modula agent receives them only inside the existing grant window of a Modula tool call, next to its gallery capabilities.

The settings contract stays the closed allowlist it already is, with revision checks and 30-day recovery. Roles stays administrator-only, because it changes what WordPress roles may do. Social media credentials, the Modula AI key and toggle, MCP Connections, Diagnostics and the panels Pro adds are outside the contract. The extension toggle stays limited to the license's package: Pro refuses an extension that is unknown or lacks stored entitlement. A Read-only connection may read settings but not update them or toggle extensions.

Rejected alternatives:
- Granting `manage_options` during the call. It reaches every WordPress and plugin option.
- Running the call as the approving administrator. That contradicts ADR 0043 and 0044 and makes a leaked token an admin token.
- Keeping settings administrator-only. Galleries depend on Standalone slugs, Watermark and licensing, so the agent could not answer basic questions about them.
