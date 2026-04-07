/**
 * Full-width editor chrome: exit, centered editable title + status, shortcodes strip, search.
 * Preview viewport lives in the white preview toolbar ({@link PreviewViewportDropdown}).
 */
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { displayShortcut, shortcutAriaLabel } from '@wordpress/keycodes';
import { Icon, help, pencil, search } from '@wordpress/icons';
import TakeoverTopBarShortcodes from './TakeoverTopBarShortcodes';

const COMMAND_PALETTE_SHORTCUT = {
	display: displayShortcut.primary('k'),
	ariaLabel: shortcutAriaLabel.primary('k'),
};

/**
 * @param {Object}                                props
 * @param {number}                                props.galleryId
 * @param {string}                                props.postTitle
 * @param {(title: string) => void}               props.onPostTitleChange
 * @param {(value?: string) => void}              props.onPostTitleCommit
 * @param {boolean}                               props.titleDisabled
 * @param {string}                                props.postTypeSingular
 * @param {string}                                props.postStatus
 * @param {string}                                props.postStatusLabel
 * @param {Array<{value: string, label: string}>} props.postStatusChoices
 * @param {boolean}                               props.canEditGalleryStatus
 * @param {(slug: string, label: string) => void} props.onPostStatusChange
 * @param {boolean}                               props.statusBusy
 * @param {string}                                props.adminUrl
 * @param {string}                                [props.docsUrl]
 * @param {() => void}                            [props.onOpenCommandPalette]
 */
export default function GalleryTakeoverTopBar({
	galleryId,
	postTitle,
	onPostTitleChange,
	onPostTitleCommit,
	titleDisabled = false,
	postTypeSingular,
	postStatus,
	postStatusLabel,
	postStatusChoices = [],
	canEditGalleryStatus = false,
	onPostStatusChange,
	statusBusy = false,
	adminUrl,
	docsUrl = '',
	onOpenCommandPalette,
}) {
	const [statusMenuOpen, setStatusMenuOpen] = useState(false);
	const statusWrapRef = useRef(null);
	const titleInputRef = useRef(/** @type {HTMLInputElement|null} */ (null));

	const closeStatusMenu = useCallback(() => setStatusMenuOpen(false), []);

	useEffect(() => {
		if (!statusMenuOpen) {
			return undefined;
		}
		const onDoc = (e) => {
			const el = statusWrapRef.current;
			if (el && e.target instanceof Node && !el.contains(e.target)) {
				setStatusMenuOpen(false);
			}
		};
		const onKey = (e) => {
			if (e.key === 'Escape') {
				setStatusMenuOpen(false);
			}
		};
		/* Defer so the opening click’s capture phase cannot close the menu immediately */
		const t = window.setTimeout(() => {
			document.addEventListener('mousedown', onDoc, true);
			document.addEventListener('keydown', onKey);
		}, 0);
		return () => {
			window.clearTimeout(t);
			document.removeEventListener('mousedown', onDoc, true);
			document.removeEventListener('keydown', onKey);
		};
	}, [statusMenuOpen]);

	const metaLinePlain =
		postTypeSingular && postStatusLabel
			? `${postTypeSingular} • ${postStatusLabel}`
			: postStatusLabel || postTypeSingular || '';

	return (
		<header className="modula-gallery-takeover__topbar" role="banner">
			<div className="modula-gallery-takeover__topbar-inner">
				<div className="modula-gallery-takeover__topbar-left">
					<a
						className="modula-gallery-takeover__topbar-exit"
						href={adminUrl}
					>
						{__('Exit', 'modula-best-grid-gallery')}
					</a>
				</div>

				<div className="modula-gallery-takeover__topbar-center">
					<div className="modula-gallery-takeover__topbar-title-field">
						<div className="modula-gallery-takeover__topbar-title-row">
							<input
								ref={titleInputRef}
								id="modula-takeover-topbar-title"
								type="text"
								className="modula-gallery-takeover__topbar-title-input"
								value={postTitle}
								placeholder={__(
									'Untitled gallery',
									'modula-best-grid-gallery'
								)}
								disabled={titleDisabled || !galleryId}
								aria-label={__(
									'Gallery title',
									'modula-best-grid-gallery'
								)}
								onChange={(e) =>
									onPostTitleChange(e.target.value)
								}
								onBlur={(e) =>
									onPostTitleCommit?.(e.currentTarget.value)
								}
								onKeyDown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault();
										const el = e.currentTarget;
										onPostTitleCommit?.(el.value);
										el.blur();
									}
								}}
							/>
							{galleryId && !titleDisabled ? (
								<button
									type="button"
									className="modula-gallery-takeover__topbar-title-pencil"
									aria-label={__(
										'Edit gallery title',
										'modula-best-grid-gallery'
									)}
									onClick={() => {
										const el = titleInputRef.current;
										if (el && !el.disabled) {
											el.focus();
											el.select();
										}
									}}
								>
									<Icon icon={pencil} size={18} />
								</button>
							) : null}
						</div>
					</div>
					{canEditGalleryStatus &&
					postTypeSingular &&
					postStatusChoices.length > 0 ? (
						<p className="modula-gallery-takeover__topbar-meta modula-gallery-takeover__topbar-meta--split">
							<span className="modula-gallery-takeover__topbar-meta-type">
								{postTypeSingular}
							</span>
							<span
								className="modula-gallery-takeover__topbar-meta-sep"
								aria-hidden="true"
							>
								{' • '}
							</span>
							<span
								ref={statusWrapRef}
								className="modula-gallery-takeover__topbar-meta-status-wrap"
							>
								<button
									type="button"
									className="modula-gallery-takeover__topbar-meta-status"
									aria-expanded={statusMenuOpen}
									aria-haspopup="menu"
									disabled={statusBusy || !galleryId}
									onClick={() => setStatusMenuOpen((o) => !o)}
								>
									{postStatusLabel}
								</button>
								{statusMenuOpen ? (
									<ul
										className="modula-gallery-takeover__topbar-status-menu"
										role="menu"
									>
										{postStatusChoices.map((row) => {
											const selected =
												row.value === postStatus;
											return (
												<li key={row.value} role="none">
													<button
														type="button"
														className="modula-gallery-takeover__topbar-status-menu-item"
														role="menuitemradio"
														aria-checked={selected}
														onClick={() => {
															onPostStatusChange?.(
																row.value,
																row.label
															);
															closeStatusMenu();
														}}
													>
														{row.label}
													</button>
												</li>
											);
										})}
									</ul>
								) : null}
							</span>
						</p>
					) : metaLinePlain ? (
						<p className="modula-gallery-takeover__topbar-meta">
							{metaLinePlain}
						</p>
					) : null}
				</div>

				<div className="modula-gallery-takeover__topbar-right">
					<TakeoverTopBarShortcodes galleryId={galleryId} />
					{typeof onOpenCommandPalette === 'function' ? (
						<Button
							type="button"
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							icon={search}
							label={__(
								'Search settings',
								'modula-best-grid-gallery'
							)}
							shortcut={COMMAND_PALETTE_SHORTCUT}
							onClick={onOpenCommandPalette}
						/>
					) : null}
					{docsUrl ? (
						<Button
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							icon={help}
							href={docsUrl}
							target="_blank"
							rel="noopener noreferrer"
							label={__(
								'Documentation (opens in a new tab)',
								'modula-best-grid-gallery'
							)}
						/>
					) : null}
				</div>
			</div>
			<div
				className="modula-gallery-takeover__topbar-accent"
				aria-hidden="true"
			/>
		</header>
	);
}
