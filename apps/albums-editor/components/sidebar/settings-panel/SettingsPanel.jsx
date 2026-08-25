/**
 * Redesign settings panel column — header + hub body (album milestone 1).
 */
import { useMemo } from '@wordpress/element';
import { SETTINGS_EDITOR_CATEGORIES } from '../../../constants/editorStructure';
import {
	getSidebarV2CategoryPanelDesc,
	getSidebarV2DrillDescription,
} from '../../../constants/sidebarV2Meta';
import { useTakeoverSidebarStack } from '../../../context/TakeoverSidebarStackContext';
import SettingsPanelHeader from './SettingsPanelHeader';
import SettingsPanelBody from './SettingsPanelBody';

/**
 * @param {Object}                 props
 * @param {string}                 props.activeCategory
 * @param {(name: string) => void} props.setActiveCategory
 */
export default function SettingsPanel({ activeCategory, setActiveCategory }) {
	const { stack, stackDepth, popFrame, clearStack } =
		useTakeoverSidebarStack();

	const category = useMemo(
		() => SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === activeCategory),
		[activeCategory]
	);

	const activeCategoryTitle = category?.title ?? activeCategory;
	const nestedFrameTitle = stack[stack.length - 1]?.title ?? '';
	const nestedFrameHelp = stack[stack.length - 1]?.hubHelp ?? '';
	const isNested = stackDepth > 0;

	const description = useMemo(() => {
		if (isNested) {
			return getSidebarV2DrillDescription(
				nestedFrameTitle,
				nestedFrameHelp
			);
		}
		if (!category) {
			return '';
		}
		return getSidebarV2CategoryPanelDesc(
			category.name,
			category.description
		);
	}, [category, isNested, nestedFrameTitle, nestedFrameHelp]);

	if (!category) {
		return null;
	}

	return (
		<div className="modula-settings-panel">
			<SettingsPanelHeader
				title={isNested ? nestedFrameTitle : activeCategoryTitle}
				description={description}
				isNested={isNested}
				parentTitle={activeCategoryTitle}
				onBack={() => {
					if (stackDepth > 0) {
						popFrame();
						return;
					}
					clearStack();
				}}
			/>
			<div className="modula-settings-panel__scroll">
				<SettingsPanelBody
					category={category}
					onExitCategory={setActiveCategory}
				/>
			</div>
		</div>
	);
}
