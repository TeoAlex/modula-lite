import { __ } from '@wordpress/i18n';
import { humanTimeDiff } from '@wordpress/date';

/**
 * Field definitions for the gallery listing DataViews (ticket 01).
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
			render: ({ item }) => (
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
						<a
							className="modula-gallery-listing__title"
							href={item.editUrl || '#'}
						>
							{item.title}
						</a>
						{item.layoutLabel ? (
							<span className="modula-gallery-listing__layout">
								{item.layoutLabel}
							</span>
						) : null}
					</div>
				</div>
			),
		},
		{
			id: 'status',
			label: __('Status', 'modula-best-grid-gallery'),
			enableSorting: false,
			elements: [
				{
					value: 'publish',
					label: __('Published', 'modula-best-grid-gallery'),
				},
				{
					value: 'draft',
					label: __('Draft', 'modula-best-grid-gallery'),
				},
				{
					value: 'private',
					label: __('Private', 'modula-best-grid-gallery'),
				},
				{
					value: 'trash',
					label: __('Trash', 'modula-best-grid-gallery'),
				},
			],
			filterBy: {
				operators: ['isAny'],
				isPrimary: true,
			},
			getValue: ({ item }) => item.status,
			render: ({ item }) => {
				const labels = {
					publish: __('Published', 'modula-best-grid-gallery'),
					draft: __('Draft', 'modula-best-grid-gallery'),
					private: __('Private', 'modula-best-grid-gallery'),
					trash: __('Trash', 'modula-best-grid-gallery'),
				};
				return (
					<span
						className={`modula-gallery-listing__status modula-gallery-listing__status--${item.status}`}
					>
						{labels[item.status] || item.status}
					</span>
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
