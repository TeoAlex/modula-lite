/**
 * App shell: WordPress TabPanel + category content. Keeps layout concerns in one place.
 * Tabs respect category `visibleWhen` (e.g. Video only for video gallery type).
 */

import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { TabPanel } from '@wordpress/components';
import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { getVisibleCategories } from '../logic/categoryVisibility';
import { isModulaSettingsCommandPaletteKeyScope } from '../utils/isModulaSettingsCommandPaletteKeyScope';
import { scrollSettingsEditorTargetIntoView } from '../utils/scrollSettingsEditorTargetIntoView';
import AppHeader from './AppHeader';
import CategoryPanelContent from './CategoryPanelContent';
import EditorSaveBar from './EditorSaveBar';
import SettingsCommandPalette from './SettingsCommandPalette';

export default function SettingsEditorShell({ galleryId }) {
	const { form } = useGallerySettingsFormBundle();
	const FormSubscribe = form.Subscribe;

	const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
	const commandPaletteOpenRef = useRef(false);
	const [tabPanelNonce, setTabPanelNonce] = useState(0);
	const [paletteInitialTab, setPaletteInitialTab] = useState(
		/** @type {string | null} */ (null)
	);

	const openCommandPalette = useCallback(() => {
		commandPaletteOpenRef.current = true;
		setCommandPaletteOpen(true);
	}, []);

	const closeCommandPalette = useCallback(() => {
		commandPaletteOpenRef.current = false;
		setCommandPaletteOpen(false);
	}, []);

	useLayoutEffect(() => {
		commandPaletteOpenRef.current = commandPaletteOpen;
	}, [commandPaletteOpen]);

	useEffect(() => {
		const onKey = (e) => {
			if (
				!(e.metaKey || e.ctrlKey) ||
				String(e.key).toLowerCase() !== 'k'
			) {
				return;
			}
			if (commandPaletteOpenRef.current) {
				e.preventDefault();
				e.stopPropagation();
				commandPaletteOpenRef.current = false;
				setCommandPaletteOpen(false);
				return;
			}
			if (!isModulaSettingsCommandPaletteKeyScope(e.target)) {
				return;
			}
			const t = e.target;
			if (
				t instanceof HTMLInputElement ||
				t instanceof HTMLTextAreaElement ||
				t instanceof HTMLSelectElement ||
				(t && /** @type {HTMLElement} */ (t).isContentEditable)
			) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			commandPaletteOpenRef.current = true;
			setCommandPaletteOpen(true);
		};
		document.addEventListener('keydown', onKey, true);
		return () => document.removeEventListener('keydown', onKey, true);
	}, []);

	return (
		<div className="modula-settings-editor__shell">
			<AppHeader
				galleryId={galleryId}
				onOpenCommandPalette={openCommandPalette}
			/>
			<EditorSaveBar />
			<FormSubscribe selector={(s) => s.values}>
				{(values) => (
					<SettingsEditorShellTabs
						values={values}
						tabPanelNonce={tabPanelNonce}
						paletteInitialTab={paletteInitialTab}
						onTabSelect={() => setPaletteInitialTab(null)}
					/>
				)}
			</FormSubscribe>
			<SettingsCommandPalette
				isOpen={commandPaletteOpen}
				onClose={closeCommandPalette}
				onNavigate={(target) => {
					setPaletteInitialTab(target.categoryName);
					setTabPanelNonce((n) => n + 1);
					scrollSettingsEditorTargetIntoView(target, {
						settleMs: 320,
					});
				}}
			/>
			<p className="modula-settings-editor__footer-hint">
				{__(
					'Form state is managed by TanStack Form; the server sanitizes on save.',
					'modula-best-grid-gallery'
				)}
			</p>
		</div>
	);
}

/**
 * @param {Object}                                    props
 * @param {Record<string, Record<string, unknown>>}   props.values
 * @param {number}                                    props.tabPanelNonce
 * @param {string | null}                             props.paletteInitialTab
 * @param {() => void}                                props.onTabSelect
 */
function SettingsEditorShellTabs({
	values,
	tabPanelNonce,
	paletteInitialTab,
	onTabSelect,
}) {
	const visible = getVisibleCategories(SETTINGS_EDITOR_CATEGORIES, values);
	const tabs = visible.map((cat) => ({
		name: cat.name,
		title: cat.title,
		className: 'modula-settings-editor__primary-tab',
	}));
	const tabKey = tabs.map((t) => t.name).join('|');

	const initialTabName =
		paletteInitialTab &&
		visible.some((c) => c.name === paletteInitialTab)
			? paletteInitialTab
			: tabs[0]?.name ?? '';

	return (
		<TabPanel
			key={`${tabKey}-${tabPanelNonce}`}
			className="modula-settings-editor__tab-panel"
			activeClass="is-active"
			orientation="vertical"
			tabs={tabs}
			initialTabName={initialTabName}
			onSelect={onTabSelect}
		>
			{(tab) => <CategoryPanelContent categoryName={tab.name} />}
		</TabPanel>
	);
}
