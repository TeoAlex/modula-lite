import { __, sprintf } from '@wordpress/i18n';
import { Button, ExternalIcon, Toggle } from 'admin-ui';

/**
 * One extension: name, description and its on/off switch. The switch is
 * disabled while the extension is unavailable. It only shows the state:
 * turning extensions on and off comes with the toggle routes (Lite 03).
 *
 * @param {Object}                                              props
 * @param {import('../model/extensionsPageModel').ExtensionRow} props.extension
 */
function ExtensionRow({ extension }) {
	const classes = [
		'modula-extensions-table__row',
		extension.active ? 'is-active' : '',
	]
		.filter(Boolean)
		.join(' ');

	return (
		<tr className={classes}>
			<th scope="row" className="modula-extensions-table__name">
				{extension.name}
			</th>
			<td className="modula-extensions-table__description">
				{extension.description}
			</td>
			<td className="modula-extensions-table__status">
				<Toggle
					checked={extension.active}
					disabled={!extension.available}
					aria-label={extension.name}
				/>
			</td>
		</tr>
	);
}

/**
 * Pricing link of a plan the site does not cover. No prices: the pricing
 * page has them.
 *
 * @param {Object}                                           props
 * @param {import('../model/extensionsPageModel').PlanGroup} props.group
 */
function UpgradeLink({ group }) {
	return (
		<Button
			variant="primary"
			href={group.upgrade_url}
			target="_blank"
			rel="noopener noreferrer"
		>
			{sprintf(
				/* translators: %s: plan name, e.g. Trio. */
				__('Upgrade to %s', 'modula-best-grid-gallery'),
				group.label
			)}
			<ExternalIcon />
			<span className="modula-admin-sr-only">
				{__('(opens in a new tab)', 'modula-best-grid-gallery')}
			</span>
		</Button>
	);
}

/**
 * A plan's rows: its heading (name, number of extensions shown, and the
 * upgrade link when the site does not cover the plan), then its extensions.
 *
 * @param {Object}                                           props
 * @param {import('../model/extensionsPageModel').PlanGroup} props.group
 */
function PlanGroupRows({ group }) {
	const title = sprintf(
		/* translators: %s: plan name, e.g. Trio. */
		__('%s plan', 'modula-best-grid-gallery'),
		group.label
	);

	return (
		<tbody aria-label={title}>
			<tr className="modula-extensions-table__group">
				<th scope="rowgroup" colSpan={2}>
					<span className="modula-extensions-table__group-title">
						{title}
					</span>{' '}
					<span className="modula-extensions-table__group-count">
						({group.extensions.length})
					</span>
				</th>
				<td className="modula-extensions-table__group-action">
					{group.covered ? null : <UpgradeLink group={group} />}
				</td>
			</tr>
			{group.extensions.map((extension) => (
				<ExtensionRow key={extension.slug} extension={extension} />
			))}
		</tbody>
	);
}

/**
 * The extensions table, grouped by plan in catalog order.
 *
 * @param {Object}                                             props
 * @param {import('../model/extensionsPageModel').PlanGroup[]} props.groups       Groups the filter shows.
 * @param {string}                                             props.emptyMessage Shown when no group is left.
 */
export function ExtensionsTable({ groups, emptyMessage }) {
	return (
		<table className="modula-extensions-table">
			<caption className="modula-admin-sr-only">
				{__('Extensions', 'modula-best-grid-gallery')}
			</caption>
			<thead className="modula-extensions-table__head">
				<tr>
					<th scope="col" className="modula-extensions-table__name">
						{__('Extension', 'modula-best-grid-gallery')}
					</th>
					<th
						scope="col"
						className="modula-extensions-table__description"
					>
						{__('Description', 'modula-best-grid-gallery')}
					</th>
					<th scope="col" className="modula-extensions-table__status">
						{__('Status', 'modula-best-grid-gallery')}
					</th>
				</tr>
			</thead>
			{0 === groups.length ? (
				<tbody>
					<tr>
						<td
							colSpan={3}
							className="modula-extensions-table__empty"
						>
							{emptyMessage}
						</td>
					</tr>
				</tbody>
			) : (
				groups.map((group) => (
					<PlanGroupRows key={group.plan} group={group} />
				))
			)}
		</table>
	);
}
