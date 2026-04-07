/**
 * Top-level category list — click drills forward into settings (Customizer-style).
 * Categories with `visibleWhen` (e.g. Video) are omitted unless the rule matches.
 */

import { useLayoutEffect, useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, chevronRight, layout } from '@wordpress/icons';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { TAKEOVER_CATEGORY_ICONS } from '../constants/takeoverCategoryIcons';
import { getVisibleCategories } from '../logic/categoryVisibility';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';

/**
 * @param {Object}                 props
 * @param {string}                 props.activeCategory         Currently open category slug (settings panel).
 * @param {(name: string) => void} props.onActiveCategoryChange When the visible set changes and the active slug is gone.
 * @param {(name: string) => void} props.onSelect               Open this category’s settings in the sidebar.
 */
export default function TakeoverSidebarNav({
	activeCategory,
	onActiveCategoryChange,
	onSelect,
}) {
	const { form } = useGallerySettingsFormBundle();

	return (
		<form.Subscribe selector={(s) => s.values}>
			{(values) => (
				<TakeoverSidebarNavInner
					values={values}
					activeCategory={activeCategory}
					onActiveCategoryChange={onActiveCategoryChange}
					onSelect={onSelect}
				/>
			)}
		</form.Subscribe>
	);
}

/**
 * @param {Object}                                  props
 * @param {Record<string, Record<string, unknown>>} props.values
 * @param {string}                                  props.activeCategory
 * @param {(name: string) => void}                  props.onActiveCategoryChange
 * @param {(name: string) => void}                  props.onSelect
 */
function TakeoverSidebarNavInner({
	values,
	activeCategory,
	onActiveCategoryChange,
	onSelect,
}) {
	const visible = useMemo(
		() => getVisibleCategories(SETTINGS_EDITOR_CATEGORIES, values),
		[values]
	);

	useLayoutEffect(() => {
		if (visible.length === 0) {
			return;
		}
		if (!visible.some((c) => c.name === activeCategory)) {
			onActiveCategoryChange(visible[0].name);
		}
	}, [visible, activeCategory, onActiveCategoryChange]);

	return (
		<nav
			className="modula-gallery-takeover__sidebar-nav"
			aria-label={__('Settings sections', 'modula-best-grid-gallery')}
		>
			<ul className="modula-gallery-takeover__sidebar-list">
				{visible.map((cat) => (
					<li
						key={cat.name}
						className="modula-gallery-takeover__sidebar-item"
					>
						<button
							type="button"
							className="modula-gallery-takeover__nav-btn"
							onClick={() => onSelect(cat.name)}
							aria-label={sprintf(
								/* translators: %s: settings section title (e.g. Gallery, Lightbox). */
								__(
									'Open %s settings',
									'modula-best-grid-gallery'
								),
								cat.title
							)}
						>
							<span
								className="modula-gallery-takeover__nav-icon-wrap"
								aria-hidden="true"
							>
								<Icon
									icon={
										TAKEOVER_CATEGORY_ICONS[cat.name] ||
										layout
									}
									size={20}
									className="modula-gallery-takeover__nav-icon"
								/>
							</span>
							<span className="modula-gallery-takeover__nav-label">
								{cat.title}
							</span>
							<Icon
								icon={chevronRight}
								className="modula-gallery-takeover__nav-chevron"
								size={18}
								aria-hidden="true"
							/>
						</button>
					</li>
				))}
			</ul>
		</nav>
	);
}
