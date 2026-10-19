import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	AdminPage,
	AdminUiRoot,
	Notice,
	NotificationsBell,
	PageHeader,
	Segmented,
	WPCHILL_NOTIFICATIONS_ROUTE,
} from 'admin-ui';
import { useExtensionsQuery } from './query/useExtensionsQuery';
import {
	EXTENSION_FILTERS,
	emptyFilterMessage,
	filterCounts,
	filterLabel,
	visibleGroups,
} from './model/extensionsPageModel';
import { ExtensionsTable } from './page/ExtensionsTable';
import { ExtensionsSkeleton } from './page/ExtensionsSkeleton';

/**
 * The header bell's avatar (the WPChill bear), which the admin assets print
 * only when the WPChill notification center is loaded. The bell shows only
 * for a non-empty string.
 *
 * @return {*} Image address as printed, or null when none was.
 */
function notificationsIcon() {
	return window.modulaExtensionsNotifications?.iconUrl ?? null;
}

/**
 * The All / Active / Inactive filter and the table it narrows.
 *
 * @param {Object}                                            props
 * @param {import('./model/extensionsPageModel').PlanGroup[]} props.groups
 */
function FilteredExtensions({ groups }) {
	const [filter, setFilter] = useState('all');
	const counts = filterCounts(groups);
	const options = EXTENSION_FILTERS.map((value) => ({
		value,
		label: filterLabel(value),
		count: counts[value],
	}));

	return (
		<>
			<Segmented
				aria-label={__('Show', 'modula-best-grid-gallery')}
				options={options}
				value={filter}
				onChange={setFilter}
			/>
			<ExtensionsTable
				groups={visibleGroups(groups, filter)}
				emptyMessage={emptyFilterMessage(filter)}
			/>
		</>
	);
}

/**
 * Page content for the load state: placeholders, the load error, or the
 * extensions.
 *
 * @param {ReturnType<typeof useExtensionsQuery>} query
 * @return {import('react').ReactNode} Content.
 */
function pageContent(query) {
	if (query.isPending) {
		return <ExtensionsSkeleton />;
	}

	if (query.isError) {
		return (
			<Notice tone="error" role="alert">
				{__(
					'The extensions could not be loaded. Reload the page to try again.',
					'modula-best-grid-gallery'
				)}
			</Notice>
		);
	}

	return <FilteredExtensions groups={query.data} />;
}

export default function ExtensionsPage() {
	const query = useExtensionsQuery();
	const header = (
		<PageHeader title={__('Extensions', 'modula-best-grid-gallery')}>
			<NotificationsBell
				iconSrc={notificationsIcon()}
				route={WPCHILL_NOTIFICATIONS_ROUTE}
			/>
		</PageHeader>
	);

	return (
		<AdminUiRoot className="modula-extensions-page">
			<AdminPage
				header={header}
				title={__('All extensions', 'modula-best-grid-gallery')}
			>
				{pageContent(query)}
			</AdminPage>
		</AdminUiRoot>
	);
}
