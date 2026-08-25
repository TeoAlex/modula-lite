/**
 * Category rail + settings panel column (album takeover, no preview dependencies).
 */
import { useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import TakeoverSidebarNavV2 from './TakeoverSidebarNavV2';
import SettingsPanel from './settings-panel/SettingsPanel';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';

/**
 * @param {Object}                 props
 * @param {string}                 props.activeCategory
 * @param {(name: string) => void} props.setActiveCategory
 * @param {string}                 [props.docsUrl]
 */
export default function AlbumSidebarRail({
	activeCategory,
	setActiveCategory,
	docsUrl = '',
}) {
	const { clearStack } = useTakeoverSidebarStack();

	const selectCategory = useCallback(
		(name) => {
			clearStack();
			setActiveCategory(name);
		},
		[clearStack, setActiveCategory]
	);

	return (
		<aside
			className="modula-album-takeover__sidebar modula-album-takeover__sidebar--v2"
			aria-label={__('Settings', 'modula-pro')}
		>
			<div className="modula-album-takeover__sidebar-body modula-album-takeover__sidebar-body--v2">
				<div className="modula-album-takeover__sidebar-v2-columns">
					<div className="modula-album-takeover__sidebar-v2-nav-column">
						<TakeoverSidebarNavV2
							activeCategory={activeCategory}
							onActiveCategoryChange={selectCategory}
							onSelect={selectCategory}
							docsUrl={docsUrl}
						/>
					</div>
					<div className="modula-album-takeover__sidebar-v2-settings-column">
						<SettingsPanel
							activeCategory={activeCategory}
							setActiveCategory={selectCategory}
						/>
					</div>
				</div>
			</div>
		</aside>
	);
}
