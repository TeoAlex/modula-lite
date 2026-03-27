/**
 * Modula Gallery - FilterBar
 * Buttons from availableFilters; dispatch applyFilter/removeFilter/clearFilters; show active state.
 *
 * @package
 */

import { useSelector } from 'react-redux';
import { useGalleryActions } from '../hooks/useGalleryActions';

export default function FilterBar() {
	const { availableFilters, activeFilters } = useSelector(
		(state) => state.filtering
	);
	const { applyFilter, removeFilter, clearFilters } = useGalleryActions();

	if (!availableFilters?.length) {
		return null;
	}

	const isActive = (key, value) =>
		activeFilters.some(
			(f) => f.key === key && (value === undefined || f.value === value)
		);

	return (
		<div className="filters" role="group" aria-label="Gallery filters">
			{availableFilters.map((filter) => {
				const key = filter.key ?? filter.slug ?? filter.id;
				const label = filter.label ?? filter.name ?? key;
				const value = filter.value ?? filter.slug;
				const active = isActive(key, value);
				return (
					<button
						key={key + (value || '')}
						type="button"
						className={active ? 'active' : ''}
						onClick={() =>
							active ? removeFilter(key) : applyFilter(key, value)
						}
					>
						{label}
					</button>
				);
			})}
			{activeFilters.length > 0 && (
				<button type="button" onClick={() => clearFilters()}>
					Clear
				</button>
			)}
		</div>
	);
}
