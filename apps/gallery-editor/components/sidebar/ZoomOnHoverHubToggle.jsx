/**
 * Interact → On Hover: Zoom on hover projects Hover card treatment `zoom`.
 */

import { __ } from '@wordpress/i18n';
import { Toggle } from 'admin-ui';
import { AdminUiScope } from 'editor-shell';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import { FIELD_ROW_LAYOUTS } from '../field/fieldRowLayout';
import {
	isZoomOnHoverEnabled,
	nextCardTreatmentForZoomOnHoverToggle,
} from '../../logic/zoomOnHoverToggle';

const BUILDER_PATH = 'hover.builder';
const CARD_TREATMENT_KEY = 'cardTreatment';

/**
 * @param {unknown} builder
 * @return {unknown}
 */
function readCardTreatment(builder) {
	if (!builder || typeof builder !== 'object') {
		return 'none';
	}
	const treatment = builder[CARD_TREATMENT_KEY];
	return typeof treatment === 'string' && treatment !== ''
		? treatment
		: 'none';
}

/**
 * Hub / panel toggle for Zoom on hover (no persisted boolean — writes cardTreatment).
 *
 * @param {Object}  props
 * @param {boolean} [props.disabled]
 */
export default function ZoomOnHoverHubToggle({ disabled = false }) {
	const { form } = useGallerySettingsFormBundle();
	const switchId = 'modula-field-hover-zoom-on-hover';

	const writeZoomOnHover = (on) => {
		const builder = form.getFieldValue(BUILDER_PATH);
		const base = builder && typeof builder === 'object' ? builder : {};
		form.setFieldValue(BUILDER_PATH, {
			...base,
			[CARD_TREATMENT_KEY]: nextCardTreatmentForZoomOnHoverToggle(
				readCardTreatment(builder),
				on
			),
		});
	};

	return (
		<AdminUiScope>
			<form.Subscribe
				selector={(state) =>
					readCardTreatment(state.values?.hover?.builder)
				}
			>
				{(cardTreatment) => (
					// The panel's toggle row (as SchemaFieldRow draws one).
					<div
						className={`modula-settings-editor__field-row modula-settings-editor__field-row--stacked modula-settings-editor__field-row--layout-${FIELD_ROW_LAYOUTS.toggle} modula-settings-editor__field-row--toggle`}
					>
						<div className="modula-settings-editor__field-label-col">
							<label
								className="modula-settings-editor__field-label"
								htmlFor={switchId}
							>
								{__(
									'Zoom on hover',
									'modula-best-grid-gallery'
								)}
							</label>
						</div>
						<div className="modula-settings-editor__field-control-col modula-settings-editor__field-control-col--toggle-inline">
							<Toggle
								id={switchId}
								checked={isZoomOnHoverEnabled(cardTreatment)}
								disabled={disabled}
								onChange={writeZoomOnHover}
							/>
						</div>
					</div>
				)}
			</form.Subscribe>
		</AdminUiScope>
	);
}
