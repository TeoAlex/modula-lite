/**
 * Preview toolbar: quick gallery type switch (same form field + gating as sidebar select).
 */
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Icon, check, chevronDown } from '@wordpress/icons';
import { useGallerySettingsFormBundle } from '../form/GallerySettingsFormContext';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { validateFieldValue } from '../logic/validateFieldValue';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import {
	gateLockHint,
	getLightboxUpsellExtensionSlugs,
	resolveExtensionUpsellBarrier,
	resolveProGateLock,
} from '../logic/proGateLock';
import { useGalleryTypeChangeContext } from '../context/GalleryTypeChangeContext';

const FIELD_NAME = 'general.type';

/**
 * @param {'needs_pro'|'needs_plan_upgrade'|'needs_enable'|undefined} reason
 * @return {{ text: string, className: string }|null} Badge copy + modifier class for flyout rows.
 */
function badgeForGateReason(reason) {
	if (reason === 'needs_pro') {
		return {
			text: __('Pro', 'modula-best-grid-gallery'),
			className: 'is-pro',
		};
	}
	if (reason === 'needs_plan_upgrade') {
		return {
			text: __('Plan', 'modula-best-grid-gallery'),
			className: 'is-plan',
		};
	}
	if (reason === 'needs_enable') {
		return {
			text: __('Enable', 'modula-best-grid-gallery'),
			className: 'is-muted',
		};
	}
	return null;
}

/**
 * @param {{ fallbackLabel?: string }} props
 */
export default function PreviewGalleryTypeDropdown({ fallbackLabel = '' }) {
	const { form } = useGallerySettingsFormBundle();
	const galleryTypeChange = useGalleryTypeChangeContext();
	const hit = getEnrichedFieldByGroupedPath('general.type');
	const field = hit?.field;
	const [menuOpen, setMenuOpen] = useState(false);
	const wrapRef = useRef(null);
	const editor = getModulaSettingsEditorConfig();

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

	if (!field?.control || !galleryTypeChange) {
		return fallbackLabel ? (
			<span
				className="modula-gallery-takeover__preview-chrome-type"
				title={fallbackLabel}
			>
				{fallbackLabel}
			</span>
		) : null;
	}

	const schemaObj =
		field.schema && typeof field.schema === 'object' ? field.schema : null;
	const disabledByLiteSchema =
		!editor.isPro && schemaObj && schemaObj.editorDisabledInLite === true;

	const lightboxUpsellCfg =
		schemaObj && typeof schemaObj.editorLightboxLiteUpsell === 'object'
			? schemaObj.editorLightboxLiteUpsell
			: null;
	const extensionUpsellSlugs = lightboxUpsellCfg
		? getLightboxUpsellExtensionSlugs(lightboxUpsellCfg)
		: [];
	const extensionUpsellBarrier = resolveExtensionUpsellBarrier(
		extensionUpsellSlugs,
		editor
	);
	const omitControlInLite =
		schemaObj &&
		schemaObj.editorOmitControlInLite === true &&
		(!editor.isPro || (editor.isPro && extensionUpsellBarrier.blocked));

	if (omitControlInLite) {
		return fallbackLabel ? (
			<span
				className="modula-gallery-takeover__preview-chrome-type"
				title={fallbackLabel}
			>
				{fallbackLabel}
			</span>
		) : null;
	}

	const control = field.control;
	const labels = control.optionLabels || {};
	const gates = control.optionGates || {};
	const options = Array.isArray(control.options) ? control.options : [];

	const fieldValidators = {
		onChange: ({ value: v }) => {
			const r = validateFieldValue(field, v);
			return r.valid ? undefined : r.message;
		},
	};

	return (
		<form.Field name={FIELD_NAME} validators={fieldValidators}>
			{(fieldApi) => {
				const current = String(fieldApi.state.value ?? '');
				const currentLabel =
					(typeof labels[current] === 'string' && labels[current]) ||
					current.replace(/-/g, ' ') ||
					fallbackLabel;

				const applyChange = (next) => {
					if (String(next) === current) {
						closeMenu();
						return;
					}
					galleryTypeChange.makeOnChange(fieldApi)(next);
					closeMenu();
				};

				return (
					<div
						ref={wrapRef}
						className="modula-gallery-takeover__preview-type-dropdown"
					>
						<button
							type="button"
							className="modula-gallery-takeover__preview-type-trigger"
							disabled={disabledByLiteSchema}
							aria-expanded={menuOpen}
							aria-haspopup="listbox"
							aria-label={sprintf(
								/* translators: %s: current gallery layout name */
								__(
									'Gallery type: %s. Change layout',
									'modula-best-grid-gallery'
								),
								currentLabel
							)}
							onClick={() =>
								!disabledByLiteSchema && setMenuOpen((o) => !o)
							}
						>
							<span className="modula-gallery-takeover__preview-type-trigger-label">
								{currentLabel}
							</span>
							<Icon
								icon={chevronDown}
								className="modula-gallery-takeover__preview-type-trigger-chevron"
								size={18}
							/>
						</button>
						{menuOpen ? (
							<ul
								className="modula-gallery-takeover__preview-add-menu modula-gallery-takeover__preview-type-menu"
								role="listbox"
								aria-label={__(
									'Gallery type',
									'modula-best-grid-gallery'
								)}
							>
								{options.map((opt) => {
									const gate = gates[opt];
									const { allowed, reason } =
										resolveProGateLock(gate, editor);
									const actionable = !gate || allowed;
									const hint = !actionable
										? gateLockHint(reason)
										: '';
									const label =
										(typeof labels[opt] === 'string' &&
											labels[opt]) ||
										String(opt);
									const badge =
										!actionable && reason
											? badgeForGateReason(reason)
											: null;
									const selected = String(opt) === current;
									const ariaHint =
										!actionable && hint
											? sprintf(
													/* translators: 1: layout name, 2: requirement */
													__(
														'%1$s — %2$s',
														'modula-best-grid-gallery'
													),
													label,
													hint
												)
											: label;
									return (
										<li
											key={String(opt)}
											className="modula-gallery-takeover__preview-add-menu-item"
											role="none"
										>
											<button
												type="button"
												className={
													actionable
														? 'modula-gallery-takeover__preview-add-menu-btn'
														: 'modula-gallery-takeover__preview-add-menu-btn is-disabled'
												}
												role="option"
												aria-selected={selected}
												disabled={!actionable}
												onClick={() =>
													actionable &&
													applyChange(opt)
												}
												title={
													!actionable
														? hint
														: undefined
												}
												aria-label={ariaHint}
											>
												<span className="modula-gallery-takeover__preview-type-menu-row">
													<span
														className={
															selected
																? 'modula-gallery-takeover__preview-type-menu-check'
																: 'modula-gallery-takeover__preview-type-menu-check modula-gallery-takeover__preview-type-menu-check--spacer'
														}
														aria-hidden="true"
													>
														{selected ? (
															<Icon
																icon={check}
																size={18}
															/>
														) : null}
													</span>
													<span className="modula-gallery-takeover__preview-add-menu-label-wrap">
														<span className="modula-gallery-takeover__preview-add-menu-label">
															{label}
														</span>
														{badge ? (
															<span
																className={`modula-gallery-takeover__preview-add-menu-badge ${badge.className}`}
																aria-hidden="true"
															>
																{badge.text}
															</span>
														) : null}
													</span>
												</span>
											</button>
										</li>
									);
								})}
							</ul>
						) : null}
						{fieldApi.state.meta.isTouched &&
						fieldApi.state.meta.errors?.length > 0 ? (
							<p
								className="modula-gallery-takeover__preview-type-error"
								role="alert"
							>
								{fieldApi.state.meta.errors[0]}
							</p>
						) : null}
					</div>
				);
			}}
		</form.Field>
	);
}
