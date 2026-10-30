import { Dropdown } from '@wordpress/components';
import { Icon } from '@wordpress/icons';
import { __ } from '@wordpress/i18n';

/**
 * Shared listing dropdown shell (row actions, New from preset).
 *
 * @param {Object}                                                                         props
 * @param {string}                                                                         [props.className]
 * @param {string}                                                                         [props.popoverClassName]
 * @param {'bottom-start'|'bottom-end'}                                                    [props.placement]
 * @param {boolean}                                                                        [props.open]             Controlled open state.
 * @param {(nextOpen: boolean) => void}                                                    [props.onToggle]         Controlled open callback.
 * @param {(args: { isOpen: boolean, onToggle: () => void }) => import('react').ReactNode} props.renderToggle
 * @param {(args: { onClose: () => void }) => import('react').ReactNode}                   props.renderContent
 */
export function ListingDropdown({
	className = '',
	popoverClassName = 'modula-content-page-dropdown__popover',
	placement = 'bottom-start',
	open,
	onToggle,
	renderToggle,
	renderContent,
}) {
	return (
		<Dropdown
			open={open}
			onToggle={onToggle}
			popoverProps={{
				placement,
				className: popoverClassName,
			}}
			renderToggle={renderToggle}
			renderContent={({ onClose }) => (
				<div
					className={['modula-content-page-dropdown__menu', className]
						.filter(Boolean)
						.join(' ')}
				>
					{renderContent({ onClose })}
				</div>
			)}
		/>
	);
}

/**
 * @param {Object}                              props
 * @param {import('@wordpress/icons').IconType} props.icon
 * @param {string}                              props.label
 * @param {boolean}                             props.isOpen
 * @param {() => void}                          props.onToggle
 * @param {string}                              [props.className]
 */
export function ListingDropdownIconToggle({
	icon,
	label,
	isOpen,
	onToggle,
	className = '',
}) {
	return (
		<button
			type="button"
			className={[
				'modula-content-page-dropdown__icon-toggle',
				className,
				isOpen ? 'is-open' : '',
			]
				.filter(Boolean)
				.join(' ')}
			onClick={onToggle}
			aria-expanded={isOpen}
			aria-haspopup="menu"
			aria-label={label}
		>
			<Icon icon={icon} size={20} />
		</button>
	);
}

/**
 * @param {{ label: string }} props
 */
export function ListingDropdownSectionLabel({ label }) {
	return (
		<div
			className="modula-content-page-dropdown__section-label"
			role="presentation"
		>
			{label}
		</div>
	);
}

export function ListingDropdownDivider() {
	return (
		<div
			className="modula-content-page-dropdown__divider"
			role="separator"
		/>
	);
}

/**
 * @param {Object}                              props
 * @param {import('@wordpress/icons').IconType} [props.icon]
 * @param {string}                              props.label
 * @param {string}                              [props.description]
 * @param {boolean}                             [props.showProBadge]
 * @param {boolean}                             [props.isDestructive]
 * @param {boolean}                             [props.disabled]
 * @param {() => void}                          props.onClick
 */
export function ListingDropdownActionItem({
	icon,
	label,
	description,
	showProBadge = false,
	isDestructive = false,
	disabled = false,
	onClick,
}) {
	return (
		<button
			type="button"
			role="menuitem"
			className={[
				'modula-content-page-dropdown__action-item',
				description ? 'has-description' : '',
				isDestructive ? 'is-destructive' : '',
			]
				.filter(Boolean)
				.join(' ')}
			disabled={disabled}
			onClick={onClick}
		>
			{icon ? (
				<span
					className="modula-content-page-dropdown__action-item-icon"
					aria-hidden
				>
					<Icon icon={icon} size={20} />
				</span>
			) : null}
			<span className="modula-content-page-dropdown__action-item-text">
				<span className="modula-content-page-dropdown__action-item-label-row">
					<span className="modula-content-page-dropdown__action-item-label">
						{label}
					</span>
					{showProBadge ? (
						<span className="modula-content-page-dropdown__pro-badge">
							{__('Pro', 'modula-best-grid-gallery')}
						</span>
					) : null}
				</span>
				{description ? (
					<span className="modula-content-page-dropdown__action-item-description">
						{description}
					</span>
				) : null}
			</span>
		</button>
	);
}
