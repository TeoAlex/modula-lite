/**
 * Device preview width: toolbar icon (default) or top bar icon button + dark menu (`variant="topbar"`).
 */
import { Button } from '@wordpress/components';
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Icon, check, desktop, mobile, tablet } from '@wordpress/icons';

const VIEWPORTS = /** @type {const} */ ([
	{
		id: 'desktop',
		icon: desktop,
		label: __('Desktop preview', 'modula-best-grid-gallery'),
	},
	{
		id: 'tablet',
		icon: tablet,
		label: __('Tablet preview', 'modula-best-grid-gallery'),
	},
	{
		id: 'mobile',
		icon: mobile,
		label: __('Mobile preview', 'modula-best-grid-gallery'),
	},
]);

/**
 * @param {{
 *   previewViewport: 'desktop'|'tablet'|'mobile',
 *   onPreviewViewportChange: (v: 'desktop'|'tablet'|'mobile') => void,
 *   variant?: 'toolbar'|'topbar'|'sidebar-footer',
 * }} props
 */
export default function PreviewViewportDropdown({
	previewViewport,
	onPreviewViewportChange,
	variant = 'toolbar',
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const wrapRef = useRef(null);

	const closeMenu = useCallback(() => setMenuOpen(false), []);

	useEffect(() => {
		if (!menuOpen) {
			return undefined;
		}
		const onDoc = (e) => {
			const el = wrapRef.current;
			if (el && e.target instanceof Node && !el.contains(e.target)) {
				setMenuOpen(false);
			}
		};
		const onKey = (e) => {
			if (e.key === 'Escape') {
				setMenuOpen(false);
			}
		};
		const attach = () => {
			document.addEventListener('mousedown', onDoc, true);
			document.addEventListener('keydown', onKey);
		};
		if (variant === 'topbar' || variant === 'sidebar-footer') {
			const t = window.setTimeout(attach, 0);
			return () => {
				window.clearTimeout(t);
				document.removeEventListener('mousedown', onDoc, true);
				document.removeEventListener('keydown', onKey);
			};
		}
		attach();
		return () => {
			document.removeEventListener('mousedown', onDoc, true);
			document.removeEventListener('keydown', onKey);
		};
	}, [menuOpen, variant]);

	const current =
		VIEWPORTS.find((v) => v.id === previewViewport) || VIEWPORTS[0];

	if (variant === 'topbar' || variant === 'sidebar-footer') {
		const wrapClassName =
			variant === 'sidebar-footer'
				? 'modula-gallery-takeover__topbar-preview-viewport modula-gallery-takeover__topbar-preview-viewport--sidebar-footer'
				: 'modula-gallery-takeover__topbar-preview-viewport';
		const menuClassName =
			variant === 'sidebar-footer'
				? 'modula-gallery-takeover__topbar-preview-viewport-menu modula-gallery-takeover__topbar-preview-viewport-menu--sidebar-footer'
				: 'modula-gallery-takeover__topbar-preview-viewport-menu';
		const buttonClassName =
			variant === 'sidebar-footer'
				? 'modula-gallery-takeover__sidebar-save-footer__icon-btn'
				: 'modula-gallery-takeover__topbar-icon-btn';

		return (
			<div ref={wrapRef} className={wrapClassName}>
				<Button
					type="button"
					variant="tertiary"
					className={buttonClassName}
					icon={current.icon}
					label={current.label}
					aria-expanded={menuOpen}
					aria-haspopup="menu"
					onClick={() => setMenuOpen((o) => !o)}
				/>
				{menuOpen ? (
					<ul
						className={menuClassName}
						role="menu"
						aria-label={__(
							'Preview device width',
							'modula-best-grid-gallery'
						)}
					>
						{VIEWPORTS.map((row) => {
							const selected = row.id === previewViewport;
							return (
								<li key={row.id} role="none">
									<button
										type="button"
										className="modula-gallery-takeover__topbar-preview-viewport-menu-item"
										role="menuitemradio"
										aria-checked={selected}
										onClick={() => {
											onPreviewViewportChange(row.id);
											closeMenu();
										}}
									>
										<span className="modula-gallery-takeover__topbar-preview-viewport-menu-icon">
											<Icon icon={row.icon} size={18} />
										</span>
										<span className="modula-gallery-takeover__topbar-preview-viewport-menu-label">
											{row.label}
										</span>
										{selected ? (
											<Icon
												icon={check}
												size={18}
												className="modula-gallery-takeover__topbar-preview-viewport-menu-check"
											/>
										) : (
											<span className="modula-gallery-takeover__topbar-preview-viewport-menu-check" />
										)}
									</button>
								</li>
							);
						})}
					</ul>
				) : null}
			</div>
		);
	}

	return (
		<div
			ref={wrapRef}
			className="modula-gallery-takeover__preview-viewport-dropdown"
		>
			<button
				type="button"
				className="modula-gallery-takeover__preview-viewport-trigger"
				aria-expanded={menuOpen}
				aria-haspopup="menu"
				aria-label={current.label}
				onClick={() => setMenuOpen((o) => !o)}
			>
				<Icon icon={current.icon} size={18} aria-hidden="true" />
			</button>
			{menuOpen ? (
				<ul
					className="modula-gallery-takeover__preview-viewport-menu"
					role="menu"
				>
					{VIEWPORTS.map((row) => {
						const selected = row.id === previewViewport;
						return (
							<li key={row.id} role="none">
								<button
									type="button"
									className="modula-gallery-takeover__preview-viewport-menu-item"
									role="menuitemradio"
									aria-checked={selected}
									onClick={() => {
										onPreviewViewportChange(row.id);
										closeMenu();
									}}
								>
									<span className="modula-gallery-takeover__preview-viewport-menu-icon">
										<Icon icon={row.icon} size={18} />
									</span>
									<span className="modula-gallery-takeover__preview-viewport-menu-label">
										{row.label}
									</span>
									{selected ? (
										<Icon
											icon={check}
											size={18}
											className="modula-gallery-takeover__preview-viewport-menu-check"
										/>
									) : (
										<span className="modula-gallery-takeover__preview-viewport-menu-check" />
									)}
								</button>
							</li>
						);
					})}
				</ul>
			) : null}
		</div>
	);
}
