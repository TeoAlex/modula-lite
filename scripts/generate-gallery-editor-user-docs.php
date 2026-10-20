<?php

/**
 * Generate customer-friendly settings docs grouped like the editor sidebar.
 *
 * Output: apps/gallery-editor/docs/settings/{layout,lightbox,...}.md
 *
 * Usage (from repo root): php scripts/generate-gallery-editor-user-docs.php
 *
 * @package Modula
 */

$root           = dirname(__DIR__);
$doc_path       = $root . '/includes/v2/settings/data/settings-v2-document.php';
$help_path      = $root . '/includes/v2/settings/data/settings-v2-editor-field-help.php';
$nav_path       = $root . '/includes/v2/settings/data/settings-v2-editor-navigation.php';
$enrichment_path = $root . '/includes/v2/settings/data/settings-v2-docs-enrichment.php';
$out_dir        = $root . '/apps/gallery-editor/docs/settings';

if (! defined('ABSPATH')) {
	define('ABSPATH', $root . '/');
}
if (! defined('MODULA_PATH')) {
	define('MODULA_PATH', $root . '/');
}
require_once MODULA_PATH . 'includes/v2/autoload.php';

$doc        = include $doc_path;
$help       = include $help_path;
$nav        = include $nav_path;
$enrichment = include $enrichment_path;

// Drills that nest `items` get their flat `groupedPaths` the same way the editor structure does.
foreach ($nav['categories'] as $i => $category) {
	if (! empty($category['hubSections']) && is_array($category['hubSections'])) {
		$nav['categories'][$i]['hubSections'] = \Modula\V2\Settings\Settings_Schema_Exporter::derive_drill_grouped_paths($category['hubSections']);
	}
}

$group_labels = isset($nav['groupLabels']) && is_array($nav['groupLabels'])
	? $nav['groupLabels']
	: array();

/**
 * @param string $key
 * @return string
 */
function modula_docs_humanize_key($key)
{
	if (! is_string($key) || '' === $key) {
		return '';
	}
	$spaced = trim(preg_replace('/([A-Z])/', ' $1', $key));
	return ucwords(strtolower($spaced));
}

/**
 * @param string $path
 * @param array  $doc
 * @return array{0: string, 1: string, 2: array<string, mixed>|null}
 */
function modula_docs_parse_path($path, $doc)
{
	$parts = explode('.', $path, 2);
	if (2 !== count($parts)) {
		return array('', '', null);
	}
	$group = $parts[0];
	$key   = $parts[1];
	$def   = isset($doc['settings'][$group][$key]) ? $doc['settings'][$group][$key] : null;
	return array($group, $key, is_array($def) ? $def : null);
}

/**
 * @param array<string, mixed>|null $def
 * @param string                    $key
 * @return string
 */
function modula_docs_resolve_label($def, $key)
{
	if (is_array($def) && ! empty($def['editorLabel']) && is_string($def['editorLabel'])) {
		return $def['editorLabel'];
	}
	return modula_docs_humanize_key($key);
}

/**
 * @param array<string, mixed>|null $def
 * @param string                    $path
 * @param array<string, string>     $help_map
 * @param array<string, mixed>      $enrichment
 * @return string
 */
function modula_docs_field_description($def, $path, $help_map, $enrichment)
{
	$overrides = isset($enrichment['fieldDescriptions']) ? $enrichment['fieldDescriptions'] : array();
	if (isset($overrides[$path])) {
		return $overrides[$path];
	}
	if (! is_array($def)) {
		return isset($help_map[$path]) ? $help_map[$path] : '';
	}
	if (! empty($def['editorDescription']) && is_string($def['editorDescription'])) {
		return $def['editorDescription'];
	}
	if (! empty($def['description']) && is_string($def['description'])) {
		return $def['description'];
	}
	return isset($help_map[$path]) ? $help_map[$path] : '';
}

/**
 * @param string               $opt_key
 * @param string               $opt_label
 * @param string               $path
 * @param array<string, mixed> $enrichment
 * @return string
 */
function modula_docs_explain_option($opt_key, $opt_label, $path, $enrichment)
{
	$overrides = isset($enrichment['optionDescriptions']) ? $enrichment['optionDescriptions'] : array();
	$key       = $path . '::' . $opt_key;
	if (isset($overrides[$key])) {
		return $overrides[$key];
	}

	$generic = array(
		'default'  => 'Follow your global Modula setting.',
		'enabled'  => 'Turned on for this gallery.',
		'disabled' => 'Turned off for this gallery.',
		'lossless' => 'Smaller files with no visible quality loss.',
		'lossy'    => 'Balanced compression for faster loading.',
		'glossy'   => 'Strongest compression; smallest file size.',
		'both'     => 'Desktop and mobile.',
		'desktop'  => 'Desktop only.',
		'mobile'   => 'Phones and tablets only.',
	);

	if (isset($generic[$opt_key])) {
		return $generic[$opt_key];
	}

	$low = strtolower($opt_label);
	if (str_contains($low, 'column')) {
		return 'Uses ' . strtolower($opt_label) . '.';
	}

	return 'Use **' . $opt_label . '**.';
}

/**
 * @param array<string, mixed>|null $def
 * @return string
 */
function modula_docs_requirements_note($def)
{
	if (! is_array($def)) {
		return '';
	}
	$notes = array();
	if (! empty($def['editorRequiresExtensionEnabled'])) {
		$slug  = (string) $def['editorRequiresExtensionEnabled'];
		$names = array(
			'modula-speedup'         => 'Modula Speed add-on',
			'modula-video'           => 'Video add-on',
			'modula-slider'          => 'Slider add-on',
			'modula-download'        => 'Download add-on',
			'modula-image-guardian'  => 'Image Guardian add-on',
		);
		$notes[] = 'Requires the **' . ($names[$slug] ?? $slug) . '**.';
	}
	if (! empty($def['editorRequiresPro'])) {
		$notes[] = 'Requires **Modula Pro**.';
	}
	if (isset($def['editorShowInLite']) && false === $def['editorShowInLite'] && empty($notes)) {
		$notes[] = 'Part of a premium plan or add-on.';
	}
	return implode(' ', $notes);
}

/**
 * @param array<string, mixed> $doc
 * @param string               $group
 * @return string[]
 */
function modula_docs_group_field_paths($doc, $group)
{
	if (empty($doc['settings'][$group]) || ! is_array($doc['settings'][$group])) {
		return array();
	}
	$paths = array();
	foreach (array_keys($doc['settings'][$group]) as $key) {
		if ('modulaSpeedHelp' === $key) {
			continue;
		}
		$def = $doc['settings'][$group][$key];
		if (is_array($def) && ! empty($def['editorSidebarNestedOnly'])) {
			continue;
		}
		if (is_array($def) && isset($def['editorControl']['kind']) && 'speedupHelp' === $def['editorControl']['kind']) {
			continue;
		}
		$paths[] = $group . '.' . $key;
	}
	return $paths;
}

/**
 * @param array<string, mixed> $item
 * @param array<string, mixed> $doc
 * @param array<string, string> $group_labels
 * @return string[]
 */
function modula_docs_paths_for_hub_item($item, $doc, $group_labels)
{
	$paths = array();
	$type  = isset($item['type']) ? (string) $item['type'] : '';

	if ('field' === $type && ! empty($item['groupedPath'])) {
		$main = (string) $item['groupedPath'];
		$paths[] = $main;
		list(,, $def) = modula_docs_parse_path($main, $doc);
		if (is_array($def) && ! empty($def['editorSidebarNestedPanel']['groupedPaths'])) {
			foreach ($def['editorSidebarNestedPanel']['groupedPaths'] as $nested) {
				if (is_string($nested) && '' !== trim($nested)) {
					$paths[] = trim($nested);
				}
			}
		}
		return array_values(array_unique($paths));
	}

	if ('drill' !== $type) {
		return $paths;
	}

	if (! empty($item['prependGroupedPaths']) && is_array($item['prependGroupedPaths'])) {
		foreach ($item['prependGroupedPaths'] as $p) {
			if (is_string($p) && '' !== trim($p)) {
				$paths[] = trim($p);
			}
		}
	}

	if (! empty($item['groupedPaths']) && is_array($item['groupedPaths'])) {
		foreach ($item['groupedPaths'] as $p) {
			if (is_string($p) && '' !== trim($p)) {
				$paths[] = trim($p);
			}
		}
	}

	if (! empty($item['group']) && is_string($item['group'])) {
		$paths = array_merge($paths, modula_docs_group_field_paths($doc, $item['group']));
	}

	if (! empty($item['auxiliaryPanel']['groupedPath']) && is_string($item['auxiliaryPanel']['groupedPath'])) {
		$aux = trim($item['auxiliaryPanel']['groupedPath']);
		if ('' !== $aux && ! in_array($aux, $paths, true)) {
			array_unshift($paths, $aux);
		}
	}

	return array_values(array_unique($paths));
}

/**
 * @param array<string, mixed> $item
 * @param array<string, string> $group_labels
 * @return string
 */
function modula_docs_section_title($item, $group_labels)
{
	$type = isset($item['type']) ? (string) $item['type'] : '';
	if ('field' === $type) {
		list(,, $def) = modula_docs_parse_path((string) ($item['groupedPath'] ?? ''), $GLOBALS['modula_docs_doc']);
		return modula_docs_resolve_label($def, '');
	}
	if ('drill' === $type) {
		if (! empty($item['label']) && is_string($item['label'])) {
			return $item['label'];
		}
		if (! empty($item['group']) && isset($group_labels[$item['group']])) {
			return $group_labels[$item['group']];
		}
	}
	return 'Settings';
}

/**
 * @param string               $path
 * @param array<string, mixed> $doc
 * @param array<string, string> $help
 * @param array<string, mixed> $enrichment
 * @return string[]
 */
function modula_docs_render_field($path, $doc, $help, $enrichment, $section_title = '')
{
	list(, $key, $def) = modula_docs_parse_path($path, $doc);
	if (! is_array($def)) {
		return array();
	}
	if ('modulaSpeedHelp' === $key) {
		return array();
	}

	$label = modula_docs_resolve_label($def, $key);
	$type  = isset($def['type']) ? (string) $def['type'] : '';
	$desc  = modula_docs_field_description($def, $path, $help, $enrichment);
	$req   = modula_docs_requirements_note($def);
	$lines = array();

	$skip_subheading = ('' !== $section_title && strtolower($label) === strtolower($section_title));
	if (! $skip_subheading) {
		$lines[] = '### ' . $label;
		$lines[] = '';
	}

	if ('' !== $req) {
		$lines[] = $req;
		$lines[] = '';
	}

	if ('' !== $desc) {
		$lines[] = rtrim($desc, '.') . '.';
		$lines[] = '';
	} elseif ('boolean' === $type) {
		$lines[] = 'Turns this on or off for your gallery.';
		$lines[] = '';
	}

	$toggle_hints = isset($enrichment['toggleOnOff'][$path]) ? $enrichment['toggleOnOff'][$path] : null;
	if ('boolean' === $type && is_array($toggle_hints)) {
		if (! empty($toggle_hints['on'])) {
			$lines[] = '**On:** ' . $toggle_hints['on'];
			$lines[] = '';
		}
		if (! empty($toggle_hints['off'])) {
			$lines[] = '**Off:** ' . $toggle_hints['off'];
			$lines[] = '';
		}
	} elseif ('boolean' === $type) {
		$lines[] = '**On:** Visitors see or can use this feature.';
		$lines[] = '';
		$lines[] = '**Off:** This feature is hidden or inactive.';
		$lines[] = '';
	}

	if (! empty($def['enumOptionLabels']) && is_array($def['enumOptionLabels'])) {
		$lines[] = '**Options:**';
		$lines[] = '';
		foreach ($def['enumOptionLabels'] as $opt_key => $opt_label) {
			$explain = modula_docs_explain_option((string) $opt_key, (string) $opt_label, $path, $enrichment);
			$lines[] = '- **' . $opt_label . '** — ' . $explain;
		}
		$lines[] = '';
	}

	if (('integer' === $type || 'number' === $type) && (isset($def['minimum']) || isset($def['maximum']))) {
		$range = array();
		if (isset($def['minimum'])) {
			$range[] = 'from ' . $def['minimum'];
		}
		if (isset($def['maximum'])) {
			$range[] = 'to ' . $def['maximum'];
		}
		$lines[] = '**Range:** ' . implode(' ', $range) . '.';
		$lines[] = '';
	}

	if ('array' === $type && 3 === (int) ($def['minItems'] ?? 0)) {
		$lines[] = 'Enter three values: **desktop**, then **tablet**, then **mobile**.';
		$lines[] = '';
	}

	if ('object' === $type && 'builder' === $key) {
		$lines[] = 'Use the **Hover** preview panel in the editor to place text and icons and preview animations on a sample image.';
		$lines[] = '';
	}

	return $lines;
}

// Global for section title resolver.
$GLOBALS['modula_docs_doc'] = $doc;

$category_intros  = $enrichment['categoryIntros'] ?? array();
$category_nav     = $enrichment['categoryNavHelp'] ?? array();
$section_intros   = $enrichment['sectionIntros'] ?? array();
$section_vis      = $enrichment['sectionVisibility'] ?? array();

$index_lines = array(
	'# Gallery settings',
	'',
	'Documentation grouped the same way as the **sidebar in the gallery editor**.',
	'',
	'Open a gallery → pick a sidebar tab (Layout, Interaction, …) → open a section (Story, Captions & titles, …) → find the option by its **exact label**.',
	'',
);

// Remove legacy per-schema-group numbered files.
foreach (glob($out_dir . '/[0-9][0-9]-*.md') as $legacy) {
	unlink($legacy);
}

$written_paths = array();

foreach ($nav['categories'] as $category) {
	if (! is_array($category)) {
		continue;
	}

	$cat_name  = isset($category['name']) ? (string) $category['name'] : '';
	$cat_title = isset($category['title']) ? (string) $category['title'] : $cat_name;
	if ('' === $cat_name) {
		continue;
	}

	$lines   = array();
	$lines[] = '# ' . $cat_title;
	$lines[] = '';

	$nav_help = $category_nav[$cat_name] ?? ($category['description'] ?? '');
	if ('' !== $nav_help) {
		$lines[] = '*' . $nav_help . '*';
		$lines[] = '';
	}

	$panel_desc = $category_intros[$cat_name] ?? '';
	if ('' !== $panel_desc) {
		$lines[] = $panel_desc;
		$lines[] = '';
	}

	if (isset($section_vis[$cat_name])) {
		$lines[] = '> **When you see this tab:** ' . $section_vis[$cat_name];
		$lines[] = '';
	}

	$lines[] = '---';
	$lines[] = '';

	$option_count = 0;

	if (! empty($category['hubSections']) && is_array($category['hubSections'])) {
		foreach ($category['hubSections'] as $hub_section) {
			if (empty($hub_section['items']) || ! is_array($hub_section['items'])) {
				continue;
			}
			foreach ($hub_section['items'] as $item) {
				if (! is_array($item)) {
					continue;
				}

				$section_title = modula_docs_section_title($item, $group_labels);
				if ('field' === ($item['type'] ?? '') && ! empty($item['groupedPath'])) {
					list(,, $main_def) = modula_docs_parse_path((string) $item['groupedPath'], $doc);
					$section_title       = modula_docs_resolve_label($main_def, '');
					if ('general.type' === $item['groupedPath']) {
						$section_title = 'Gallery type';
					}
					if ('lightbox.lightbox' === $item['groupedPath']) {
						$section_title = 'Image click behavior';
					}
					if ('filters.filters' === $item['groupedPath']) {
						$section_title = 'Filter tags';
					}
				}

				$section_key = $cat_name . '::' . $section_title;
				$lines[]     = '## ' . $section_title;
				$lines[]     = '';

				if (isset($section_intros[$section_key])) {
					$lines[] = $section_intros[$section_key];
					$lines[] = '';
				}

				if (isset($section_vis[$section_key])) {
					$lines[] = '*' . $section_vis[$section_key] . '*';
					$lines[] = '';
				}

				$field_paths = modula_docs_paths_for_hub_item($item, $doc, $group_labels);
				foreach ($field_paths as $path) {
					if (isset($written_paths[$path])) {
						continue;
					}
					$block = modula_docs_render_field($path, $doc, $help, $enrichment, $section_title);
					if (array() === $block) {
						continue;
					}
					$written_paths[$path] = true;
					$option_count++;
					$lines                    = array_merge($lines, $block);
				}

				$lines[] = '---';
				$lines[] = '';
			}
		}
	}

	$file = $out_dir . '/' . $cat_name . '.md';
	file_put_contents($file, implode("\n", $lines));
	$index_lines[] = '- [' . $cat_title . '](./' . $cat_name . '.md) — ' . $option_count . ' options';
}

$index_lines[] = '';
$index_lines[] = '---';
$index_lines[] = '';
$index_lines[] = 'Regenerate: `php scripts/generate-gallery-editor-user-docs.php`';
$index_lines[] = '';
$index_lines[] = 'Enrichment source: `includes/v2/settings/data/settings-v2-docs-enrichment.php`';

file_put_contents($out_dir . '/README.md', implode("\n", $index_lines) . "\n");

echo 'Wrote sidebar-grouped docs to ' . $out_dir . PHP_EOL;
