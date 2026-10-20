/**
 * A run of field rows: per-device fields share one row (`editorUi.row`),
 * toggle hierarchies collapse, and each single field renders through
 * `renderField` (hub row or stacked schema row).
 */
import { Fragment } from '@wordpress/element';
import SchemaCompositeRow from '../../schema/SchemaCompositeRow';
import SchemaCollapsibleFieldGroup from '../../schema/SchemaCollapsibleFieldGroup';

/**
 * @param {Object}                                       props
 * @param {object[]}                                     props.rows        Display buckets (`getNestedStackRows`).
 * @param {(field: Object) => import('react').ReactNode} props.renderField One field's row.
 */
export default function SettingsPanelFieldRows({ rows, renderField }) {
	return rows.map((row, index) => {
		if (row.type === 'hierarchy') {
			return (
				<SchemaCollapsibleFieldGroup
					key={`hierarchy-${row.parentField.groupedPath}`}
					parentField={row.parentField}
					childRowBuckets={row.childRowBuckets}
				/>
			);
		}
		if (row.type === 'composite') {
			return (
				<SchemaCompositeRow
					key={`composite-${row.fields[0]?.groupedPath || index}`}
					fields={row.fields}
				/>
			);
		}
		const field = row.fields[0];
		return (
			<Fragment key={field.groupedPath}>{renderField(field)}</Fragment>
		);
	});
}
