/**
 * Full-width editor chrome: exit + undo/redo, centered document title pill, shortcodes, search.
 * Publish/status controls are intentionally omitted here (Gutenberg parity) — planned for sidebar
 * document panel or save footer. Preview viewport and appearance live in the sidebar save footer.
 */
import { useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { displayShortcut, shortcutAriaLabel } from '@wordpress/keycodes';
import { Icon, chevronLeft, pencil, search, wordpress } from '@wordpress/icons';
import TakeoverTopBarShortcodes from './TakeoverTopBarShortcodes';

const COMMAND_PALETTE_SHORTCUT = {
	display: displayShortcut.primary('k'),
	ariaLabel: shortcutAriaLabel.primary('k'),
};

/**
 * @param {Object}                                   props
 * @param {number}                                   props.galleryId
 * @param {string}                                   props.postTitle
 * @param {(title: string) => void}                  props.onPostTitleChange
 * @param {(value?: string) => void}                 props.onPostTitleCommit
 * @param {boolean}                                  props.titleDisabled
 * @param {string}                                   [props.postTypeSingular] Reserved — document meta relocation.
 * @param {string}                                   [props.postStatus] Reserved — document meta relocation.
 * @param {string}                                   [props.postStatusLabel] Reserved — document meta relocation.
 * @param {Array<{value: string, label: string}>}    [props.postStatusChoices] Reserved — document meta relocation.
 * @param {boolean}                                  [props.canEditGalleryStatus] Reserved — document meta relocation.
 * @param {(slug: string, label: string) => void}    [props.onPostStatusChange] Reserved — document meta relocation.
 * @param {boolean}                                  [props.statusBusy] Reserved — document meta relocation.
 * @param {string}                                   props.adminUrl
 * @param {() => void}                               [props.onOpenCommandPalette]
 * @param {import('react').ReactNode}                [props.undoRedoControls]
 */
export default function GalleryTakeoverTopBar({
	galleryId,
	postTitle,
	onPostTitleChange,
	onPostTitleCommit,
	titleDisabled = false,
	adminUrl,
	onOpenCommandPalette,
	undoRedoControls = null,
}) {
	const titleInputRef = useRef(/** @type {HTMLInputElement|null} */ (null));

	return (
		<header className="modula-gallery-takeover__topbar" role="banner">
			<div className="modula-gallery-takeover__topbar-inner">
				<div className="modula-gallery-takeover__topbar-left">
					<div className="modula-gallery-takeover__topbar-left-cluster">
						<a
							className="modula-gallery-takeover__topbar-exit"
							href={adminUrl}
							aria-label={__(
								'Back to WordPress dashboard',
								'modula-best-grid-gallery'
							)}
						>
							<span
								className="modula-gallery-takeover__topbar-exit-icons"
								aria-hidden="true"
							>
								<span className="modula-gallery-takeover__topbar-exit-icon modula-gallery-takeover__topbar-exit-icon--wp">
									<Icon icon={wordpress} size={20} />
								</span>
								<span className="modula-gallery-takeover__topbar-exit-icon modula-gallery-takeover__topbar-exit-icon--back">
									<Icon icon={chevronLeft} size={20} />
								</span>
							</span>
							<span className="screen-reader-text">
								{__(
									'Back to WordPress dashboard',
									'modula-best-grid-gallery'
								)}
							</span>
						</a>
						{undoRedoControls}
					</div>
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
									<Icon icon={pencil} size={14} />
								</button>
							) : null}
						</div>
					</div>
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
				</div>
			</div>
			<div
				className="modula-gallery-takeover__topbar-accent"
				aria-hidden="true"
			/>
		</header>
	);
}
