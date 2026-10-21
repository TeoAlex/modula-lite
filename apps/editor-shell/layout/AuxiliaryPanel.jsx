import { __ } from '@wordpress/i18n';
import { Icon, closeSmall } from '@wordpress/icons';
import AdminUiScope from '../appearance/AdminUiScope';

/**
 * The tools column beside the artboard (the hover effect builder). The
 * editor puts its panel in as children. The column sits outside the
 * sidebar's admin-ui scope, so it brings its own for its chrome.
 *
 * @param {Object}                    props
 * @param {string}                    props.label    Names the column.
 * @param {import('react').ReactNode} props.children
 */
export function AuxiliaryPanel({ label, children }) {
	return (
		<AdminUiScope>
			<aside className="modula-takeover__aux-panel" aria-label={label}>
				{children}
			</aside>
		</AdminUiScope>
	);
}

/**
 * Header of a tools panel: title, optional description, optional Close.
 *
 * @param {Object}     props
 * @param {string}     props.title
 * @param {string}     [props.description]
 * @param {() => void} [props.onClose]     Without it there is no Close (panels a sidebar category opens).
 * @param {string}     [props.className]
 * @param {string}     [props.closeLabel]
 */
export function AuxiliaryPanelHead({
	title,
	description,
	onClose,
	className = '',
	closeLabel,
}) {
	const classes = ['modula-takeover__aux-panel-head', className]
		.filter(Boolean)
		.join(' ');
	const label =
		typeof closeLabel === 'string' && closeLabel.trim() !== ''
			? closeLabel.trim()
			: __('Close panel', 'modula-best-grid-gallery');

	return (
		<header className={classes}>
			<div className="modula-takeover__aux-panel-head-text">
				<h2 className="modula-takeover__aux-panel-title">{title}</h2>
				{description ? (
					<p className="modula-takeover__aux-panel-hint">
						{description}
					</p>
				) : null}
			</div>
			{typeof onClose === 'function' ? (
				<button
					type="button"
					className="modula-takeover__aux-panel-close"
					aria-label={label}
					onClick={onClose}
				>
					<Icon icon={closeSmall} size={24} />
				</button>
			) : null}
		</header>
	);
}
