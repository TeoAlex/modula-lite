/**
 * Full-width album editor chrome: back to albums, centered title, save status.
 */
import { useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Icon, chevronLeft, pencil } from '@wordpress/icons';
import TakeoverTopBarSaveStatus from './TakeoverTopBarSaveStatus';

/**
 * @param {Object}                                   props
 * @param {number}                                   props.albumId
 * @param {string}                                   props.postTitle
 * @param {(title: string) => void}                  props.onPostTitleChange
 * @param {(value?: string) => void}                 props.onPostTitleCommit
 * @param {boolean}                                  [props.titleDisabled]
 * @param {string}                                   props.adminUrl
 */
export default function AlbumTakeoverTopBar({
	albumId,
	postTitle,
	onPostTitleChange,
	onPostTitleCommit,
	titleDisabled = false,
	adminUrl,
}) {
	const titleInputRef = useRef(/** @type {HTMLInputElement|null} */ (null));
	const backLabel = __('Albums', 'modula-pro');

	return (
		<header className="modula-album-takeover__topbar" role="banner">
			<div className="modula-album-takeover__topbar-inner">
				<div className="modula-album-takeover__topbar-left">
					<div className="modula-album-takeover__topbar-left-cluster">
						<a
							className="modula-album-takeover__topbar-exit"
							href={adminUrl}
							aria-label={__(
								'Back to Albums',
								'modula-pro'
							)}
						>
							<span
								className="modula-album-takeover__topbar-exit-icon"
								aria-hidden="true"
							>
								<Icon icon={chevronLeft} size={20} />
							</span>
							<span className="modula-album-takeover__topbar-exit-label">
								{backLabel}
							</span>
						</a>
					</div>
				</div>

				<div className="modula-album-takeover__topbar-center">
					<div className="modula-album-takeover__topbar-title-field">
						<div className="modula-album-takeover__topbar-title-row">
							<input
								ref={titleInputRef}
								id="modula-takeover-topbar-title"
								type="text"
								className="modula-album-takeover__topbar-title-input"
								value={postTitle}
								placeholder={__(
									'Untitled album',
									'modula-pro'
								)}
								disabled={titleDisabled || !albumId}
								aria-label={__(
									'Album title',
									'modula-pro'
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
							{albumId && !titleDisabled ? (
								<button
									type="button"
									className="modula-album-takeover__topbar-title-pencil"
									tabIndex={-1}
									aria-label={__(
										'Edit album title',
										'modula-pro'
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

				<div className="modula-album-takeover__topbar-right">
					<TakeoverTopBarSaveStatus />
				</div>
			</div>
		</header>
	);
}
