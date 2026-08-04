/**
 * Gallery editor sidebar — two-column nav + settings, always visible.
 */
import { useMemo } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, chevronLeft } from '@wordpress/icons';
import { SETTINGS_EDITOR_CATEGORIES } from '../../constants/editorStructure';
import { getSidebarV2CategoryPanelDesc } from '../../constants/sidebarV2Meta';
import TakeoverSidebarNavV2 from './TakeoverSidebarNavV2';
import CategoryPanelContentV2 from './CategoryPanelContentV2';

/**
 * @param {Object} props
 * @param {string} props.activeCategory
 * @param {(name: string) => void} props.setActiveCategory
 * @param {string} props.activeCategoryTitle
 * @param {string} props.nestedFrameTitle
 * @param {number} props.stackDepth
 * @param {() => void} props.popFrame
 * @param {() => void} props.clearSidebarNestedStack
 * @param {string}                                   [props.docsUrl]
 * @param {'desktop'|'tablet'|'mobile'}              [props.previewViewport]
 * @param {(v: 'desktop'|'tablet'|'mobile') => void} [props.onPreviewViewportChange]
 */
export default function GallerySidebar({
	activeCategory,
	setActiveCategory,
	activeCategoryTitle,
	nestedFrameTitle,
	stackDepth,
	popFrame,
	clearSidebarNestedStack,
	docsUrl = '',
	previewViewport = 'desktop',
	onPreviewViewportChange,
}) {
	const category = useMemo(
		() => SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === activeCategory),
		[activeCategory]
	);

	const panelDescription = useMemo(() => {
		if (stackDepth > 0 || !category) {
			return '';
		}
		return getSidebarV2CategoryPanelDesc(
			category.name,
			category.description
		);
	}, [category, stackDepth]);

	return (
		<aside
			className="modula-gallery-takeover__sidebar modula-gallery-takeover__sidebar--v2"
			aria-label={__('Settings', 'modula-best-grid-gallery')}
		>
			<div className="modula-gallery-takeover__sidebar-body modula-gallery-takeover__sidebar-body--v2">
				<div className="modula-gallery-takeover__sidebar-v2-columns">
					<div className="modula-gallery-takeover__sidebar-v2-nav-column">
						<TakeoverSidebarNavV2
							activeCategory={activeCategory}
							onActiveCategoryChange={setActiveCategory}
							onSelect={setActiveCategory}
							docsUrl={docsUrl}
							previewViewport={previewViewport}
							onPreviewViewportChange={onPreviewViewportChange}
						/>
					</div>
					<div className="modula-gallery-takeover__sidebar-v2-settings-column">
						<header
							className={`modula-gallery-takeover__sidebar-v2-context${
								stackDepth > 0
									? ' modula-gallery-takeover__sidebar-v2-context--nested'
									: ''
							}`}
						>
							{stackDepth > 0 ? (
								<button
									type="button"
									className="modula-gallery-takeover__sidebar-v2-context-back"
									onClick={() => {
										if (stackDepth > 0) {
											popFrame();
											return;
										}
										clearSidebarNestedStack();
									}}
									aria-label={sprintf(
										/* translators: %s: active parent settings section title. */
										__(
											'Back to %s',
											'modula-best-grid-gallery'
										),
										activeCategoryTitle
									)}
								>
									<Icon
										icon={chevronLeft}
										size={20}
										aria-hidden="true"
									/>
								</button>
							) : null}
							<div className="modula-gallery-takeover__sidebar-v2-context-copy">
								<span className="modula-gallery-takeover__sidebar-v2-context-label">
									{stackDepth > 0
										? activeCategoryTitle
										: __(
												'Editing',
												'modula-best-grid-gallery'
											)}
								</span>
								<h2
									className="modula-gallery-takeover__sidebar-v2-context-title"
									id={
										stackDepth > 0
											? 'modula-gallery-takeover-nested-frame-title'
											: undefined
									}
								>
									{stackDepth > 0
										? nestedFrameTitle
										: activeCategoryTitle}
								</h2>
								{panelDescription ? (
									<p className="modula-gallery-takeover__sidebar-v2-context-desc">
										{panelDescription}
									</p>
								) : null}
							</div>
						</header>
						<div className="modula-gallery-takeover__sidebar-settings-inner modula-gallery-takeover__sidebar-settings-inner--v2">
							<CategoryPanelContentV2
								categoryName={activeCategory}
							/>
						</div>
					</div>
				</div>
			</div>
		</aside>
	);
}
