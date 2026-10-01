# Modula read abilities (contract version 1)

WordPress 6.9 introduced the native Abilities API. Modula registers this optional
integration only when WordPress supplies the API. Normal gallery administration
and rendering continue without it. MCP is optional and installed separately;
Modula does not bundle a transport or create credentials.

## Registered operations

| Stable ability name | Input | Output and effect |
| --- | --- | --- |
| `modula/discover` | `page`, `per_page` | A page of operation contracts plus stored Lite/Compatible Pro/extension state. Read only. |
| `modula/list-galleries` | `page`, `per_page`, optional `search` and `status` | A page of accessible Beta gallery summaries. Read only. |
| `modula/read-gallery` | Required integer `id`, `page`, `per_page` | Gallery summary, safe grouped settings, and a page of permitted stored items. Read only. |

Every response has `schema_version: "1"`, `page`, `per_page`, `total`, and
`total_pages`. Pages start at 1, default to 1 and are limited to 1,000,000.
`per_page` defaults to 20 and accepts integers from 1 to 100. An out-of-range
page returns an empty result page. Unknown input fields and invalid input types
are rejected by WordPress before execution. An omitted input is supported for
discovery/listing; reading requires an explicit target.

The registered input/output JSON schemas are authoritative. Retrieve them with
`wp_get_ability( $name )->get_input_schema()` and `get_output_schema()`, through
the official adapter's ability-information tool, or from Modula discovery.
The read schema describes returned types; it does not grant write support or
declare all stored values to be currently usable in Lite.

### Discovery

`operations` entries contain `name`, `status`, `description`, and `readonly`.
Registered read operations additionally contain their `input_schema` and
`output_schema`. `available` means the named ability is registered on this site;
execution still checks the actor and target. `unavailable` identifies an absent
operation or excluded classic mutations. `planned` entries identify semantic
families with no executable ability or promised future stable ability name:
gallery mutations, albums, presets, media organization, storage, Proofing, AI,
site administration, and request recovery. A Pro extension being available or
enabled does not make a planned operation executable.

`features` contains Lite/Pro versions, `compatible_pro`, `license_status`,
`license_source: "stored"`, and `extensions`, keyed by extension slug with
`available` (existing plan entitlement) and `enabled` (current extension toggle).
The Pro version floor is 3.0.0. Extension state is provided by Compatible Pro's
pure inspection seam; without that seam the extension map is empty and license
status is `unknown`. Without Compatible Pro, the map is empty and license status
is `unavailable`. Stored license status is `active`, `inactive`, or `unknown`;
it is not a fresh provider verification. No license key or license payload is
returned. Reading a missing plan derives the normal plan fallback in memory and
does not save or refresh it.

### Gallery listing and reading

Listing returns `galleries`, sorted by increasing gallery ID. `search` defaults
to an empty string and accepts up to 200 characters using WordPress post-search
semantics. `status` accepts `any` (default), `publish`, `draft`, `pending`,
`private`, `future`, or `trash`. `any` covers those six explicit statuses;
auto-drafts are omitted. Each summary contains `id`, `title`, `status`,
`editor_url`, and `shortcode`. An editor URL is an authenticated administration
link. This contract does not return a guessed public URL.

Reading returns `gallery` (the summary plus `settings`) and `items`. Its paging
fields describe permitted items, not settings. `items[].id` is the attachment
integer identity or the existing embedded/video-template string identity;
`itemKind` is `image`, `content_block`, or `shortcode` (video templates retain
the stored image-kind convention). Embedded fields and image fields are
explicitly described in the output schema. HTML and shortcode source are
returned as stored content, never rendered or executed. Bootstrap URLs and
rendered fragments are excluded. Author-entered title, caption, CSS, HTML, and
shortcode text remain authored content; this projection is not a content scanner.

Reads use stored grouped settings and stored item rows. They do not repair
metadata, convert classic objects, promote auto-drafts, render shortcodes,
derive/ingest bound-gallery source membership, resolve remote providers, update
licenses, or refresh caches. Known in-memory legacy normalization may affect the
projection, but no persisted data is changed. A later explicit source operation
is required for bound-gallery provider work.

Grouped settings use a recursively closed schema allowlist. Unknown fields,
machine credential fields (including gallery passwords, API keys, tokens and
license keys), and unsupported data types are omitted for every actor. This
applies to administrators too. Site options, all post metadata, the full editor
bootstrap and raw provider/license payloads are never general read outputs.

## Permissions

All three operations require an authenticated WordPress actor with the current
gallery CPT's `edit_posts` capability. This uses the registered capability,
including Roles customization, rather than a hard-coded administrator role.
Every gallery needs `edit_post` for that exact target; private galleries also
need `read_post`. Full administrative settings are therefore not exposed merely
because a gallery is published or its shortcode is readable by visitors.

Listing excludes unauthorized targets before pagination and counting. Direct
reads deny unauthorized/missing targets without returning gallery content.
Authorized requests for classic objects return `modula_classic_unsupported`;
they do not convert the object. Attachment rows require the actor's current
`edit_post` capability for the attachment; inaccessible or missing attachment
rows and inaccessible embedded attachment references are omitted. Counts cover
only permitted rows. Discovery does not grant any target permission.

Successful reads share exactly the same domain projection through native calls
and MCP. Native failures use WordPress errors; the official adapter can wrap or
simplify the error message. Callers must inspect transport errors and the
adapter's `success` result before treating a response as a gallery result.

## Native WordPress connection

Run within an authenticated WordPress context, after plugins have loaded:

```php
$catalog = wp_get_ability( 'modula/discover' )->execute(
    array( 'page' => 1, 'per_page' => 20 )
);
$gallery = wp_get_ability( 'modula/read-gallery' )->execute(
    array( 'id' => 123, 'page' => 1, 'per_page' => 20 )
);
if ( is_wp_error( $gallery ) ) {
    // Handle denied access, unsupported targets or invalid input.
}
```

The target ID is illustrative. The native path requires no MCP plugin.

## Official MCP adapter connection

Install and activate the [official WordPress MCP adapter](https://github.com/WordPress/mcp-adapter)
separately. Its default HTTP endpoint is
`https://YOUR-SITE/wp-json/mcp/mcp-adapter-default-server`. Connect using the
acting WordPress user's authentication, for example a WordPress Application
Password over HTTPS. Follow the adapter's transport/authentication documentation
for the client in use. No gallery password or Modula license key authenticates
this connection.

Initialize the MCP session, then use the adapter's default server tools:

1. `mcp-adapter-discover-abilities` discovers MCP-exposed abilities.
2. `mcp-adapter-get-ability-info` with `{"ability_name":"modula/read-gallery"}`
   retrieves the native schema.
3. `mcp-adapter-execute-ability` calls the native ability. Example arguments:

```json
{
  "ability_name": "modula/read-gallery",
  "parameters": { "id": 123, "page": 1, "per_page": 20 }
}
```

Use the same execution tool with `ability_name: "modula/discover"` and
`parameters: {"page":1,"per_page":20}` for Modula feature/operation discovery.
The default server's tools are a transport layer; their hyphenated names do not
replace Modula's stable slash-separated native ability names. Modula separately
declares native REST visibility (`show_in_rest`) and official MCP exposure
(`mcp.public`). Read-only annotations reflect the actual domain operations.

For a local authenticated WP-CLI client, the adapter documents
`wp mcp-adapter serve --server=mcp-adapter-default-server --user=YOUR-USER`.
This identity is still subject to all target capabilities. Modula does not
install a client proxy, change transport permissions or manage credentials.

## Verification scope

WordPress 6.9 is the API baseline, not proof that every installed-site combination
has been exercised. Ticket 02 evidence records the exact tested current
WordPress/PHP/adapter versions, Lite/Compatible Pro builds, native/MCP results,
API-absent boot boundary, cleanup, and any verification gaps. Component-level
baseline checks and a full installed-site run are distinct evidence. Do not infer
compatibility with an untested version or transport from registration alone.
