/**
 * Takeover preview toolbar: one device icon + dropdown (desktop / tablet / mobile).
 */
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
 * }} props
 */
export default function PreviewViewportDropdown({
	previewViewport,
	onPreviewViewportChange,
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
		document.addEventListener('mousedown', onDoc, true);
		document.addEventListener('keydown', onKey);
		return () => {
			document.removeEventListener('mousedown', onDoc, true);
			document.removeEventListener('keydown', onKey);
		};
	}, [menuOpen]);

	const current = VIEWPORTS.find((v) => v.id === previewViewport) || VIEWPORTS[0];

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
