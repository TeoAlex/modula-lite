/**
 * Multiple schema fields on one visual row (e.g. width + height; gutters D/T/M).
 */

import { __ } from '@wordpress/i18n';
import SchemaFieldRow from './SchemaFieldRow';

/**
 * @param {Object}   props
 * @param {string}   props.groupKey
 * @param {Object[]} props.fields   Enriched schema fields sharing the same `editorUi.row`.
 * @param {boolean}  props.disabled
 */
export default function SchemaCompositeRow({ groupKey, fields, disabled }) {
	const n = fields.length;
	const withHeading = fields[0]?.editorUi?.compositeHeading === true;
	const stackTitle =
		fields[0]?.editorUi?.compositeStackTitle ??
		(withHeading ? __('Gutter', 'modula-best-grid-gallery') : '');

	let gridClass =
		'modula-settings-editor__composite-grid modula-settings-editor__composite-grid--cells-auto';
	if (n === 2) {
		const equal =
			fields[0]?.editorUi?.compositeEqualColumns === true;
		gridClass = equal
			? 'modula-settings-editor__composite-grid modula-settings-editor__composite-grid--cells-2-equal'
			: 'modula-settings-editor__composite-grid modula-settings-editor__composite-grid--cells-2';
	} else if (n === 3) {
		gridClass =
			'modula-settings-editor__composite-grid modula-settings-editor__composite-grid--cells-3';
	}

	const grid = (
		<div className={gridClass}>
			{fields.map((field) => (
				<SchemaFieldRow
					key={field.groupedPath}
					groupKey={groupKey}
					field={field}
					disabled={disabled}
					variant="inline"
				/>
			))}
		</div>
	);

	if (withHeading) {
		return (
			<div className="modula-settings-editor__field-row modula-settings-editor__field-row--composite modula-settings-editor__field-row--composite-with-heading">
				<div className="modula-settings-editor__composite-with-heading-inner">
					<div className="modula-settings-editor__composite-stack-heading">
						{stackTitle}
					</div>
					{grid}
				</div>
			</div>
		);
	}

	return (
		<div className="modula-settings-editor__field-row modula-settings-editor__field-row--composite">
			{grid}
		</div>
	);
}
