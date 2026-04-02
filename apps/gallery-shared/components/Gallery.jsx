/**
 * Modula Gallery - Top-level component
 * Renders layout by config.type, FilterBar (if enabled), PaginationControls (if enabled).
 * Same wrapper id/classes as PHP shortcode.
 *
 * @package
 */

import { useSelector } from 'react-redux';
import { getLayoutComponent } from '../layouts';
import FilterBar from './FilterBar';
import PaginationControls from './PaginationControls';

export default function Gallery() {
	const config = useSelector((state) => state.gallery.config);
	const metadata = useSelector((state) => state.gallery.metadata);
	const filtering = useSelector((state) => state.filtering);
	const pagination = useSelector((state) => state.pagination);
	const hideVisitorChrome =
		metadata?.displayContext === 'settings-editor-preview';

	const rawType = config?.type || 'creative-gallery';
	const layoutType =
		rawType === 'grid' && config?.grid_type === 'automatic'
			? 'justified-grid'
			: rawType;
	const LayoutComponent = getLayoutComponent(layoutType);

	return (
		<>
			{!hideVisitorChrome && filtering.enabled && <FilterBar />}
			<LayoutComponent />
			{!hideVisitorChrome && pagination.enabled && <PaginationControls />}
		</>
	);
}
