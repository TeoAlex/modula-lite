#!/usr/bin/env node
/**
 * @deprecated Use `php scripts/generate-modula-settings-schemas.php` (npm run generate:settings-schemas).
 * Retained temporarily for diffing; canonical export is PHP (Settings_Schema_Exporter + Field_Registry).
 *
 * Legacy: Merge Field Registry / adapter mapping + generated v2 JSON + optional sample payload.
 * Canonical output is PHP → apps/settings-editor/generated/modula-settings-form-schema.js (with __() for wp_set_script_translations).
 * This script still writes modula-settings-form-schema.json only for emergency diffing — do not use in CI.
 *
 * Usage (from repo root): node scripts/generate-modula-settings-form-schema.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname( fileURLToPath( import.meta.url ) );
const root = path.join( __dirname, '..' );

function stripPhpBlockComments( src ) {
	return src.replace( /\/\*[\s\S]*?\*\//g, '' );
}

function parseAdapterMapping( phpPath ) {
	const raw = fs.readFileSync( phpPath, 'utf8' );
	const start = raw.indexOf( '$flat_to_grouped = array(' );
	if ( start === -1 ) {
		throw new Error( 'Could not find $flat_to_grouped in adapter' );
	}
	const sub = raw.slice( start );
	const depth = { p: 0 };
	let i = sub.indexOf( '(' ) + 1;
	let end = -1;
	for ( let j = i; j < sub.length; j++ ) {
		const c = sub[ j ];
		if ( c === '(' ) {
			depth.p++;
		} else if ( c === ')' && depth.p > 0 ) {
			depth.p--;
		} else if ( c === ')' && depth.p === 0 ) {
			end = j;
			break;
		}
	}
	const body = stripPhpBlockComments( sub.slice( i, end ) );
	const re =
		/'([^']+)'\s*=>\s*array\(\s*'group'\s*=>\s*'([^']+)',\s*'key'\s*=>\s*'([^']+)'\s*\)/g;
	const map = {};
	let m;
	while ( ( m = re.exec( body ) ) !== null ) {
		map[ m[ 1 ] ] = { group: m[ 2 ], key: m[ 3 ] };
	}
	return map;
}

function inferControl( schemaField, flatKey, gKey ) {
	if ( ! schemaField || typeof schemaField !== 'object' ) {
		return { kind: 'text' };
	}
	const t = schemaField.type;
	const low = `${ flatKey } ${ gKey }`.toLowerCase();
	if ( t === 'boolean' ) {
		return { kind: 'toggle' };
	}
	if ( t === 'integer' ) {
		const c = { kind: 'number' };
		if ( schemaField.minimum !== undefined ) {
			c.min = schemaField.minimum;
		}
		if ( schemaField.maximum !== undefined ) {
			c.max = schemaField.maximum;
		}
		if (
			c.min !== undefined &&
			c.max !== undefined &&
			c.max - c.min <= 200
		) {
			c.kind = 'range';
		}
		return c;
	}
	if ( t === 'array' ) {
		if (
			schemaField.items &&
			schemaField.items.type === 'integer' &&
			schemaField.minItems === 3 &&
			schemaField.maxItems === 3
		) {
			return { kind: 'tuple3', itemType: 'integer', labels: [ 'desktop', 'tablet', 'mobile' ] };
		}
		return { kind: 'stringList', note: 'array field — implement as repeater or tags' };
	}
	if ( t === 'object' ) {
		const props = schemaField.properties || {};
		if ( props.width && props.height ) {
			return { kind: 'dimensions', fields: [ 'width', 'height' ] };
		}
		return { kind: 'object', note: 'nested object' };
	}
	if ( t === 'string' ) {
		if ( Array.isArray( schemaField.enum ) && schemaField.enum.length > 0 ) {
			return { kind: 'select', options: schemaField.enum };
		}
		if ( low.includes( 'color' ) || low.endsWith( 'colour' ) ) {
			return { kind: 'color', acceptAlpha: true };
		}
		if ( flatKey === 'style' || gKey === 'style' ) {
			return { kind: 'textarea' };
		}
		if ( flatKey === 'emailMessage' || flatKey === 'password' ) {
			return { kind: 'textarea' };
		}
		return { kind: 'text' };
	}
	return { kind: 'text' };
}

function titleCaseGroup( id ) {
	return id
		.replace( /([A-Z])/g, ' $1' )
		.replace( /^./, ( s ) => s.toUpperCase() )
		.trim();
}

/**
 * Schema keys consumed only by the React settings editor (ignored by PHP sanitizer usage).
 *
 * @param {object|null} schemaField
 * @return {object|null}
 */
function schemaForFormExport( schemaField ) {
	if ( ! schemaField || typeof schemaField !== 'object' ) {
		return schemaField;
	}
	if ( ! schemaField.editorControl ) {
		return schemaField;
	}
	const { editorControl, ...rest } = schemaField;
	return rest;
}

/**
 * Merge v2 `editorControl` onto inferred control; optional row chrome hints on the field.
 *
 * @param {object}      control
 * @param {object|null} schemaField
 * @param {object}      field       Mutated in place for `editorHideRowLabel` when needed.
 * @return {object}
 */
function applyEditorControl( control, schemaField, field ) {
	if ( ! schemaField || typeof schemaField.editorControl !== 'object' ) {
		return control;
	}
	const ec = { ...schemaField.editorControl };
	if ( ec.hideRowLabel ) {
		field.editorHideRowLabel = true;
		delete ec.hideRowLabel;
	}
	return { ...control, ...ec };
}

function main() {
	const adapterPath = path.join( root, 'includes/v2/settings/class-adapter.php' );
	const schemaPath = path.join( root, 'apps/settings-editor/generated/modula-settings-schema-v2.json' );
	const payloadPath = path.join( root, 'modula-last-save-payload.json' );
	const outPath = path.join( root, 'apps/settings-editor/generated/modula-settings-form-schema.json' );

	const mapping = parseAdapterMapping( adapterPath );
	const schemaDoc = JSON.parse( fs.readFileSync( schemaPath, 'utf8' ) );
	const settingsSchema = schemaDoc.settings || {};

	let sampleFlat = {};
	if ( fs.existsSync( payloadPath ) ) {
		const payload = JSON.parse( fs.readFileSync( payloadPath, 'utf8' ) );
		if ( payload[ 'modula-settings' ] && typeof payload[ 'modula-settings' ] === 'object' ) {
			sampleFlat = payload[ 'modula-settings' ];
		}
	}

	const flatKeysMapped = new Set( Object.keys( mapping ) );
	const flatKeysInSample = new Set( Object.keys( sampleFlat ) );
	const inPayloadNotInAdapter = [ ...flatKeysInSample ].filter(
		( k ) => ! flatKeysMapped.has( k )
	);

	const deprecatedFlatKeys = new Set( [
		'slider_slidesToScroll',
		'slider_tablet_scrolls',
		'slider_mobile_scrolls',
	] );

	const groups = {};

	for ( const [ flatKey, { group, key } ] of Object.entries( mapping ) ) {
		if ( ! groups[ group ] ) {
			groups[ group ] = {
				id: group,
				label: titleCaseGroup( group ),
				fields: [],
			};
		}
		const schemaField =
			settingsSchema[ group ] && settingsSchema[ group ][ key ]
				? settingsSchema[ group ][ key ]
				: null;

		const field = {
			flatKey,
			groupedPath: `${ group }.${ key }`,
			groupedKey: key,
			schema:
				schemaForFormExport( schemaField ) || {
					type: 'unknown',
					note: 'missing from modula-settings-schema-v2.json',
				},
			control: inferControl( schemaField, flatKey, key ),
		};
		field.control = applyEditorControl(
			field.control,
			schemaField,
			field
		);

		if ( sampleFlat.hasOwnProperty( flatKey ) ) {
			field.sampleValue = sampleFlat[ flatKey ];
		}
		if ( deprecatedFlatKeys.has( flatKey ) ) {
			field.deprecated = true;
			field.deprecatedNote =
				'Kept for legacy Slick/admin; v2 React carousel may ignore.';
		}

		groups[ group ].fields.push( field );
	}

	for ( const g of Object.keys( groups ) ) {
		groups[ g ].fields.sort( ( a, b ) => a.flatKey.localeCompare( b.flatKey ) );
	}

	const orderedGroupIds = Object.keys( settingsSchema );
	const groupsArray = orderedGroupIds
		.filter( ( id ) => groups[ id ] )
		.map( ( id ) => groups[ id ] );
	const orphanGroupIds = Object.keys( groups ).filter( ( id ) => ! orderedGroupIds.includes( id ) );
	for ( const id of orphanGroupIds.sort() ) {
		groupsArray.push( groups[ id ] );
	}

	const out = {
		$comment:
			'Generated by scripts/generate-modula-settings-form-schema.mjs — do not hand-edit; regen after adapter/schema changes.',
		version: '1.0',
		generatedAt: new Date().toISOString(),
		sources: {
			adapter: 'includes/v2/settings/class-adapter.php',
			typesSchema: 'apps/settings-editor/generated/modula-settings-schema-v2.json',
			samplePayload: fs.existsSync( payloadPath ) ? 'modula-last-save-payload.json' : null,
		},
		stats: {
			mappedFields: Object.keys( mapping ).length,
			groups: groupsArray.length,
			flatKeysInSampleNotInAdapter: inPayloadNotInAdapter.length,
		},
		flatKeysInSampleNotInAdapter: inPayloadNotInAdapter.sort(),
		groups: groupsArray,
	};

	fs.writeFileSync( outPath, JSON.stringify( out, null, 2 ) + '\n', 'utf8' );
	console.log( 'Wrote', outPath );
	console.log(
		'Payload keys not in adapter:',
		inPayloadNotInAdapter.length ? inPayloadNotInAdapter.join( ', ' ) : '(none)'
	);
}

main();
