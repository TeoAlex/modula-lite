/**
 * Status-bar last-step control → history jump popover (past / current / future).
 */
import { useEffect, useId, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * @param {{
 *   lastStepLabel: string,
 *   stackVersion: number,
 *   historyEntries: Array<{
 *     index: number,
 *     type: 'settings'|'layout',
 *     label: string,
 *     position: 'past'|'current'|'future',
 *   }>,
 *   jumpTo: (index: number) => unknown,
 * }} props
 */
export default function GalleryEditorHistoryJumpControl({
	lastStepLabel,
	stackVersion,
	historyEntries,
	jumpTo,
}) {
	const [open, setOpen] = useState(false);
	const wrapRef = useRef(/** @type {HTMLDivElement|null} */ (null));
	const triggerRef = useRef(/** @type {HTMLButtonElement|null} */ (null));
	const currentEntryRef = useRef(/** @type {HTMLButtonElement|null} */ (null));
	const dialogId = useId();
	const headingId = `${dialogId}-heading`;

	useEffect(() => {
		if (!open) {
			return undefined;
		}
		const focusTimer = window.setTimeout(() => {
			currentEntryRef.current?.focus();
		}, 0);
		const onDoc = (e) => {
			const el = wrapRef.current;
			if (el && e.target instanceof Node && !el.contains(e.target)) {
				setOpen(false);
			}
		};
		const onKey = (e) => {
			if (e.key === 'Escape') {
				setOpen(false);
				triggerRef.current?.focus();
			}
		};
		const t = window.setTimeout(() => {
			document.addEventListener('mousedown', onDoc, true);
			document.addEventListener('keydown', onKey);
		}, 0);
		return () => {
			window.clearTimeout(focusTimer);
			window.clearTimeout(t);
			document.removeEventListener('mousedown', onDoc, true);
			document.removeEventListener('keydown', onKey);
		};
	}, [open]);

	if (!lastStepLabel) {
		return null;
	}

	const entries = Array.isArray(historyEntries) ? historyEntries : [];

	return (
		<div
			ref={wrapRef}
			className="modula-gallery-takeover__status-bar-jump"
		>
			<button
				type="button"
				ref={triggerRef}
				key={`step-${stackVersion}-${lastStepLabel}`}
				className="modula-gallery-takeover__status-bar-step"
				aria-expanded={open}
				aria-haspopup="dialog"
				aria-controls={open ? dialogId : undefined}
				title={lastStepLabel}
				onClick={() => setOpen((v) => !v)}
			>
				{lastStepLabel}
			</button>
			{open && entries.length > 0 ? (
				<div
					id={dialogId}
					className="modula-gallery-takeover__status-bar-history-popover"
					role="dialog"
					aria-labelledby={headingId}
				>
					<h2
						id={headingId}
						className="modula-gallery-takeover__status-bar-history-popover-heading"
					>
						{__('Settings history', 'modula-best-grid-gallery')}
					</h2>
					<ul
						className="modula-gallery-takeover__status-bar-history-list"
						role="list"
					>
						{entries.map((entry) => {
							const isCurrent = entry.position === 'current';
							return (
								<li key={`${entry.index}-${entry.label}`}>
									<button
										type="button"
										ref={
											isCurrent
												? currentEntryRef
												: undefined
										}
										className={
											isCurrent
												? 'modula-gallery-takeover__status-bar-history-entry is-current'
												: `modula-gallery-takeover__status-bar-history-entry is-${entry.position}`
										}
										aria-current={
											isCurrent ? 'step' : undefined
										}
										onClick={() => {
											if (isCurrent) {
												setOpen(false);
												triggerRef.current?.focus();
												return;
											}
											jumpTo(entry.index);
											setOpen(false);
											triggerRef.current?.focus();
										}}
									>
										{entry.label}
									</button>
								</li>
							);
						})}
					</ul>
				</div>
			) : null}
		</div>
	);
}
