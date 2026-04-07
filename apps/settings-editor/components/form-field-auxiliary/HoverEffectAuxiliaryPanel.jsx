/**
 * Hover-effect catalog in the auxiliary column (shared head + list body).
 */
import { __ } from '@wordpress/i18n';
import { buildHoverEffectOptions } from '../../utils/buildHoverEffectOptions';
import AuxiliaryPanelHeadWithClose from './AuxiliaryPanelHeadWithClose';
import { FieldValidationError } from './shared';

/** @param {Record<string, unknown>} props */
export default function HoverEffectAuxiliaryPanel({
	form,
	fieldName,
	fieldValidators,
	label,
	disabledByLiteSchema,
	onClosePanel,
}) {
	const hoverHint = __(
		'Hover over an image in the gallery to preview.',
		'modula-best-grid-gallery'
	);

	return (
		<div
			className="modula-gallery-takeover__aux-form-field"
			role="region"
			aria-label={label}
		>
			<AuxiliaryPanelHeadWithClose
				title={label}
				description={hoverHint}
				onClose={onClosePanel}
			/>
			<form.Field name={fieldName} validators={fieldValidators}>
				{(fieldApi) => {
					const { options, catalog, normalizedValue } =
						buildHoverEffectOptions(fieldApi.state.value);
					if (options.length === 0) {
						return (
							<p className="modula-gallery-takeover__aux-form-field-error">
								{__(
									'Hover catalog not loaded. Use the sidebar control.',
									'modula-best-grid-gallery'
								)}
							</p>
						);
					}
					let sel = null;
					if (normalizedValue && catalog && typeof catalog === 'object') {
						const entry = catalog[normalizedValue];
						sel = typeof entry === 'object' ? entry : null;
					}
					return (
						<div className="modula-gallery-takeover__aux-form-field-body">
							<ul
								className="modula-gallery-takeover__aux-form-field-list"
								aria-label={label}
							>
								{options.map(({ value: slug, label: optLabel }) => {
									const isSel = normalizedValue === slug;
									return (
										<li key={slug}>
											<button
												type="button"
												className={`modula-gallery-takeover__aux-form-field-option${
													isSel ? ' is-selected' : ''
												}`}
												disabled={disabledByLiteSchema}
												onClick={() =>
													fieldApi.handleChange(slug)
												}
											>
												<span className="modula-gallery-takeover__aux-form-field-option-label">
													{optLabel}
												</span>
											</button>
										</li>
									);
								})}
							</ul>
							{sel ? (
								<ul
									className="modula-gallery-takeover__aux-form-field-badges"
									aria-label={__(
										'Effect supports',
										'modula-best-grid-gallery'
									)}
								>
									{sel.supportsTitle ? (
										<li>
											{__(
												'Title',
												'modula-best-grid-gallery'
											)}
										</li>
									) : null}
									{sel.supportsCaption ? (
										<li>
											{__(
												'Caption',
												'modula-best-grid-gallery'
											)}
										</li>
									) : null}
									{sel.supportsSocial ? (
										<li>
											{__(
												'Social icons',
												'modula-best-grid-gallery'
											)}
										</li>
									) : null}
									{sel.extraScript ? (
										<li>
											{__(
												'Loads extra script',
												'modula-best-grid-gallery'
											)}
										</li>
									) : null}
								</ul>
							) : null}
							<FieldValidationError fieldApi={fieldApi} />
						</div>
					);
				}}
			</form.Field>
		</div>
	);
}
