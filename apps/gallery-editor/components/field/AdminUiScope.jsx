/**
 * admin-ui tokens exist only under `AdminUiRoot` (ADR 0050). Settings fields
 * render in the settings panel, the metabox editor and in Pro surfaces
 * (proofing renders the host's `SchemaFieldRow`), so each field surface wraps
 * itself in this scope: the outermost one adds the root in the editor's
 * appearance, nested ones add nothing.
 *
 * The root uses `display: contents`, so adding it never changes a row's
 * grid or flex layout; tokens and type still inherit through it.
 */
import { createContext, useContext } from '@wordpress/element';
import { AdminUiRoot } from 'admin-ui';
import { useSettingsEditorAppearance } from 'editor-shell';

const AdminUiScopeContext = createContext(false);

/**
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.children
 */
export default function AdminUiScope({ children }) {
	const isInsideScope = useContext(AdminUiScopeContext);
	if (isInsideScope) {
		return children;
	}

	return <AdminUiScopeRoot>{children}</AdminUiScopeRoot>;
}

/**
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.children
 */
function AdminUiScopeRoot({ children }) {
	const { appearance } = useSettingsEditorAppearance();

	return (
		<AdminUiScopeContext.Provider value>
			<AdminUiRoot
				appearance={appearance}
				className="modula-settings-editor__admin-ui-scope"
			>
				{children}
			</AdminUiRoot>
		</AdminUiScopeContext.Provider>
	);
}
