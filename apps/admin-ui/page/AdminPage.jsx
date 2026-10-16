import { __ } from '@wordpress/i18n';
import { Button } from '../button/Button';
import { CheckIcon } from '../icons/icons';

/**
 * @typedef {'dirty' | 'saving' | 'saved'} SaveState
 */

/**
 * Header text for each save state.
 *
 * @return {Record<SaveState, string>} Labels by state.
 */
function saveStateLabels() {
	return {
		dirty: __('Unsaved changes', 'modula-best-grid-gallery'),
		saving: __('Saving…', 'modula-best-grid-gallery'),
		saved: __('All changes saved', 'modula-best-grid-gallery'),
	};
}

/**
 * Page header: the title, the save state and the page's single Save button.
 *
 * Save stays focusable when there is nothing to save (`aria-disabled`), as in
 * the design, so keyboard focus is not lost when a save finishes.
 *
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.title
 * @param {SaveState}                 props.saveState
 * @param {Function}                  props.onSave
 * @param {import('react').ReactNode} [props.children] Shown after Save (the notification bell).
 */
export function PageHeader({ title, saveState, onSave, children = null }) {
	const canSave = 'dirty' === saveState;
	const isSaving = 'saving' === saveState;
	const labels = saveStateLabels();
	// While saving, the button says "Saving…" (artboard); the state text is
	// only announced, so the header does not show it twice.
	const stateClasses = [
		'modula-admin-page-header__state',
		`is-${saveState}`,
		isSaving ? 'modula-admin-sr-only' : '',
	]
		.filter(Boolean)
		.join(' ');
	const save = () => {
		if (canSave) {
			onSave();
		}
	};

	return (
		<div className="modula-admin-page-header">
			<h1 className="modula-admin-page-header__title">{title}</h1>
			<div className="modula-admin-page-header__actions">
				<span className={stateClasses} role="status">
					{labels[saveState]}
				</span>
				<Button
					variant="primary"
					className="modula-admin-page-header__save"
					icon={<CheckIcon />}
					aria-disabled={!canSave}
					onClick={save}
				>
					{isSaving
						? labels.saving
						: __('Save changes', 'modula-best-grid-gallery')}
				</Button>
				{children}
			</div>
		</div>
	);
}

/**
 * Settings-style page: header on top, a nav column and the content column.
 * At 782px and below the nav stacks above the content.
 *
 * @param {Object}                    props
 * @param {import('react').ReactNode} props.header   A PageHeader.
 * @param {import('react').ReactNode} props.nav      A Nav.
 * @param {import('react').ReactNode} props.title    Title of the current section.
 * @param {import('react').ReactNode} props.children Section content (cards).
 */
export function AdminPage({ header, nav, title, children }) {
	return (
		<div className="modula-admin-page">
			{header}
			<div className="modula-admin-page__body">
				{nav}
				<div className="modula-admin-page__content">
					<div className="modula-admin-page__inner">
						<h2 className="modula-admin-page__title">{title}</h2>
						{children}
					</div>
				</div>
			</div>
		</div>
	);
}
