/**
 * Hub section `type: drill` — V2 row with helper text and chevron.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useTakeoverSidebarStack } from '../../context/TakeoverSidebarStackContext';
import CategoryHubSettingRowV2 from './CategoryHubSettingRowV2';

/**
 * @param {Object}   props
 * @param {string}   props.label Row label (already translated).
 * @param {string}   [props.helper] Secondary helper line.
 * @param {string[]} props.groupedPaths Paths to render inside the nested frame.
 * @param {Object}   [props.auxiliaryPanel] Optional middle-column panel while this frame is open.
 * @param {string}   [props.nestedUpsellGroupedPath] Upsell field when gated paths are hidden.
 */
export default function CategoryHubDrillRowV2({
	label,
	helper = '',
	groupedPaths,
	auxiliaryPanel = null,
	nestedUpsellGroupedPath = '',
}) {
	const { pushFrame } = useTakeoverSidebarStack();
	const canOpen = Array.isArray(groupedPaths) && groupedPaths.length > 0;

	return (
		<CategoryHubSettingRowV2
			label={label}
			helper={helper}
			onActivate={
				canOpen
					? () => {
							pushFrame({
								title: label,
								groupedPaths,
								...(auxiliaryPanel ? { auxiliaryPanel } : {}),
								...(typeof nestedUpsellGroupedPath ===
									'string' &&
								nestedUpsellGroupedPath.trim() !== ''
									? {
											nestedUpsellGroupedPath:
												nestedUpsellGroupedPath.trim(),
										}
									: {}),
							});
						}
					: undefined
			}
			activateDisabled={!canOpen}
			activateLabel={
				canOpen
					? sprintf(
							/* translators: %s: subsection title (e.g. Slider). */
							__('Open %s settings', 'modula-best-grid-gallery'),
							label
						)
					: __(
							'No options to show for the current gallery type.',
							'modula-best-grid-gallery'
						)
			}
		/>
	);
}
