import { __ } from '@wordpress/i18n';
import { humanTimeDiff } from '@wordpress/date';
import { listingRowToFields } from './listingRowToFields';
import { ShortcodeCell } from './ShortcodeCell';

const STATUS_LABELS = {
	publish: __('Published', 'modula-best-grid-gallery'),
	draft: __('Draft', 'modula-best-grid-gallery'),
	private: __('Private', 'modula-best-grid-gallery'),
	trash: __('Trash', 'modula-best-grid-gallery'),
};

const BADGE_LABELS = {
	beta: __('Beta', 'modula-best-grid-gallery'),
	proofing: __('Proofing', 'modula-best-grid-gallery'),
	password: __('Password', 'modula-best-grid-gallery'),
	inAlbum: __('In Album', 'modula-best-grid-gallery'),
};

/**
 * @param {import('./listingRowToFields').ListingBadgeId[]} badges
 */
function RowBadges({ badges }) {
	if (!badges.length) {
		return null;
	}
	return (
		<span className="modula-gallery-listing__badges">
			{badges.map((id) => (
				<span
					key={id}
					className={`modula-gallery-listing__badge modula-gallery-listing__badge--${id}`}
				>
					{BADGE_LABELS[id] || id}
				</span>
			))}
		</span>
	);
}

/**
 * Field definitions for the gallery listing DataViews.
 *
 * @return {import('@wordpress/dataviews').Field[]}
 */
export function getListingFields() {
	return [
		{
			id: 'gallery',
			label: __('Gallery', 'modula-best-grid-gallery'),
			enableHiding: false,
			enableSorting: true,
			getValue: ({ item }) => item.title,
			render: ({ item }) => {
				const { badges } = listingRowToFields(item);
				const titleBadges = badges.filter((id) => id !== 'password');
				return (
					<div className="modula-gallery-listing__gallery-cell">
						{item.thumbnailUrl ? (
							<img
								className="modula-gallery-listing__thumb"
								src={item.thumbnailUrl}
								alt=""
							/>
						) : (
							<span
								className="modula-gallery-listing__thumb modula-gallery-listing__thumb--empty"
								aria-hidden="true"
							/>
						)}
						<div className="modula-gallery-listing__gallery-meta">
							<div className="modula-gallery-listing__title-row">
								<a
									className="modula-gallery-listing__title"
									href={item.editUrl || '#'}
								>
									{item.title}
								</a>
								<RowBadges badges={titleBadges} />
							</div>
							{item.layoutLabel ? (
								<span className="modula-gallery-listing__layout">
									{item.layoutLabel}
								</span>
							) : null}
						</div>
					</div>
				);
			},
		},
		{
			id: 'items',
			label: __('Items', 'modula-best-grid-gallery'),
			enableSorting: false,
			getValue: ({ item }) => item.items?.total ?? 0,
			render: ({ item }) => {
				const { itemsPrimary, itemsSecondary } =
					listingRowToFields(item);
				return (
					<div className="modula-gallery-listing__items">
						<span className="modula-gallery-listing__items-primary">
							{itemsPrimary}
						</span>
						{itemsSecondary ? (
							<span className="modula-gallery-listing__items-secondary">
								{itemsSecondary}
							</span>
						) : null}
					</div>
				);
			},
		},
		{
			id: 'shortcodes',
			label: __('Shortcodes', 'modula-best-grid-gallery'),
			enableSorting: false,
			getValue: ({ item }) => listingRowToFields(item).shortcode,
			render: ({ item }) => (
				<ShortcodeCell shortcode={listingRowToFields(item).shortcode} />
			),
		},
		{
			id: 'status',
			label: __('Status', 'modula-best-grid-gallery'),
			enableSorting: false,
			elements: [
				{
					value: 'publish',
					label: STATUS_LABELS.publish,
				},
				{
					value: 'draft',
					label: STATUS_LABELS.draft,
				},
				{
					value: 'private',
					label: STATUS_LABELS.private,
				},
				{
					value: 'trash',
					label: STATUS_LABELS.trash,
				},
			],
			filterBy: {
				operators: ['isAny'],
				isPrimary: true,
			},
			getValue: ({ item }) => item.status,
			render: ({ item }) => {
				const { status, badges } = listingRowToFields(item);
				const showPassword = badges.includes('password');
				return (
					<div className="modula-gallery-listing__status-cell">
						<span
							className={`modula-gallery-listing__status modula-gallery-listing__status--${status}`}
						>
							{STATUS_LABELS[status] || status}
						</span>
						{showPassword ? (
							<span className="modula-gallery-listing__password-hint">
								{__('Password', 'modula-best-grid-gallery')}
							</span>
						) : null}
					</div>
				);
			},
		},
		{
			id: 'updated',
			label: __('Updated', 'modula-best-grid-gallery'),
			enableSorting: true,
			getValue: ({ item }) => item.updatedAt,
			render: ({ item }) => {
				if (!item.updatedAt) {
					return '—';
				}
				try {
					return humanTimeDiff(item.updatedAt, Date.now());
				} catch (e) {
					return item.updatedAt;
				}
			},
		},
	];
}
