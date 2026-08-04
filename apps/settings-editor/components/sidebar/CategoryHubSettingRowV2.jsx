/**
 * Shared V2 hub row shell — label, helper, and trailing control (toggle, chevron, etc.).
 */
import { __ } from '@wordpress/i18n';
import { Icon, chevronRight } from '@wordpress/icons';

/**
 * @param {Object}      props
 * @param {string}      props.label
 * @param {string}      [props.helper]
 * @param {string}      [props.labelId]
 * @param {'row'|'featured'} [props.variant]
 * @param {import('react').ReactNode} [props.trailing] Right-side control cluster.
 * @param {import('react').ReactNode} [props.control] Full-width control (featured cards).
 * @param {import('react').ReactNode} [props.footnote]
 * @param {() => void}  [props.onActivate] Whole-row click (drill rows).
 * @param {boolean}     [props.activateDisabled]
 * @param {string}      [props.activateLabel] Screen-reader label for row button.
 */
export default function CategoryHubSettingRowV2({
	label,
	helper = '',
	labelId,
	variant = 'row',
	trailing = null,
	control = null,
	footnote = '',
	onActivate,
	activateDisabled = false,
	activateLabel = '',
}) {
	const isFeatured = variant === 'featured';
	const rowClass = isFeatured
		? 'modula-settings-editor__hub-v2-setting-row modula-settings-editor__hub-v2-setting-row--featured'
		: 'modula-settings-editor__hub-v2-setting-row modula-settings-editor__hub-v2-setting-row--list';

	const titleId =
		labelId ||
		`modula-hub-v2-row-${label.replace(/\s+/g, '-').toLowerCase()}`;

	const copyBlock = (
		<div className="modula-settings-editor__hub-v2-setting-copy">
			<span
				className="modula-settings-editor__hub-v2-setting-label"
				id={titleId}
			>
				{label}
			</span>
			{helper ? (
				<span className="modula-settings-editor__hub-v2-setting-helper">
					{helper}
				</span>
			) : null}
		</div>
	);

	if (isFeatured) {
		return (
			<section className={rowClass} aria-labelledby={titleId}>
				{copyBlock}
				{control ? (
					<div className="modula-settings-editor__hub-v2-setting-control modula-settings-editor__hub-v2-setting-control--featured">
						{control}
					</div>
				) : null}
				{footnote ? (
					<p className="modula-settings-editor__hub-v2-setting-footnote">
						{footnote}
					</p>
				) : null}
			</section>
		);
	}

	const showChevronOnly = onActivate && !trailing && variant === 'row';

	const trailingNode =
		trailing ||
		(showChevronOnly ? (
			<span
				className="modula-settings-editor__hub-v2-setting-chevron"
				aria-hidden="true"
			>
				<Icon icon={chevronRight} size={18} />
			</span>
		) : null);

	const rowInner = (
		<>
			{copyBlock}
			{trailingNode ? (
				<div className="modula-settings-editor__hub-v2-setting-trailing">
					{trailingNode}
				</div>
			) : null}
		</>
	);

	if (onActivate) {
		return (
			<div className={rowClass}>
				<button
					type="button"
					className="modula-settings-editor__hub-v2-setting-activate"
					onClick={onActivate}
					disabled={activateDisabled}
					aria-labelledby={titleId}
					aria-label={
						activateLabel ||
						/* translators: %s: settings row title. */
						`${__('Open', 'modula-best-grid-gallery')} ${label}`
					}
				>
					{rowInner}
				</button>
			</div>
		);
	}

	return (
		<div className={rowClass} aria-labelledby={titleId}>
			<div className="modula-settings-editor__hub-v2-setting-body">
				{rowInner}
			</div>
			{footnote ? (
				<p className="modula-settings-editor__hub-v2-setting-footnote">
					{footnote}
				</p>
			) : null}
		</div>
	);
}
