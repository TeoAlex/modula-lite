/**
 * The Motion tab's Entrance and Hover menus (`motion.entrance`,
 * `motion.hover`): a menu select of the catalog's choices for the gallery
 * type, with the recommendation first. The Hover menu adds Customize, which
 * opens the hover builder on the preset the choice plays.
 *
 * Replay and peek (playing a choice on the canvas) come with the entrance
 * runtime (Motion ticket 04): peek hooks into `SelectMenuControl`'s
 * `onHighlight`, which reports the option the pointer or focus reaches.
 */
import { __ } from '@wordpress/i18n';
import { Button, PlanBadge } from 'admin-ui';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import {
	getMotionChoiceOptions,
	hoverPresetToPlay,
	playHoverChoiceInBuilder,
} from '../../../logic/motionChoice';
import { useHoverBuilderPanel } from '../../hover-effect-builder/useHoverBuilderPanel';
import SelectMenuControl from '../SelectMenuControl';
import { ControlHelp, describedByHelp } from './ControlHelp';

/** The hover preset that plays nothing, so it has nothing to customize. */
const NO_HOVER = 'none';

/**
 * @param {Object}           props
 * @param {Object}           props.control     `field.control` (`motionKind`: `entrance` or `hover`).
 * @param {string}           props.controlId
 * @param {string}           props.label
 * @param {string}           props.value       Stored choice.
 * @param {string}           props.galleryType `general.type`.
 * @param {Function}         props.onChange
 * @param {boolean}          props.disabled
 * @param {string|undefined} props.help
 * @param {Function}         [props.onChosen]  Runs after a choice is written.
 */
function MotionChoiceMenu({
	control,
	controlId,
	label,
	value,
	galleryType,
	onChange,
	disabled,
	help,
	onChosen,
}) {
	const editor = useModulaSettingsEditorConfig();
	const options = getMotionChoiceOptions(control.motionKind, {
		value,
		galleryType,
		editor,
	}).map((option) => ({
		...option,
		badge: option.pro ? (
			<PlanBadge
				tone="outline"
				lock
				plan={__('PRO', 'modula-best-grid-gallery')}
			/>
		) : undefined,
	}));

	return (
		<>
			<SelectMenuControl
				id={controlId}
				label={label}
				value={value}
				groups={[{ id: 'default', options }]}
				onChange={(next) => {
					onChange(next);
					onChosen?.();
				}}
				disabled={disabled}
				describedBy={describedByHelp(controlId, help)}
			/>
			<ControlHelp help={help} controlId={controlId} />
		</>
	);
}

/**
 * The Hover menu, and Customize under it while the choice plays a preset
 * other than None or the own effect. Customize first writes the preset the
 * choice plays into the builder, when the builder plays something else
 * (an `auto` choice after a gallery type change), then opens the builder.
 *
 * @param {Object} props See `MotionChoiceMenu`.
 */
function MotionHoverMenu(props) {
	const { form } = useGallerySettingsFormBundle();
	const builderPanel = useHoverBuilderPanel();
	const preset = hoverPresetToPlay(props.value, props.galleryType);
	const canCustomize = preset === null || preset.id !== NO_HOVER;

	const customize = () => {
		playHoverChoiceInBuilder(form, props.value);
		builderPanel.open();
	};

	return (
		<>
			{/* A new choice replaces the customize session. */}
			<MotionChoiceMenu {...props} onChosen={builderPanel.close} />
			{canCustomize ? (
				<div className="modula-settings-panel__hover-preset-actions">
					<Button
						variant="link"
						onClick={customize}
						disabled={props.disabled}
					>
						{__('Customize', 'modula-best-grid-gallery')}
					</Button>
				</div>
			) : null}
		</>
	);
}

/**
 * @param {Object} props See `MotionChoiceMenu`, without `galleryType`.
 */
function MotionChoiceKind(props) {
	const { form } = useGallerySettingsFormBundle();
	const Menu =
		props.control.motionKind === 'hover'
			? MotionHoverMenu
			: MotionChoiceMenu;
	return (
		<form.Subscribe selector={(s) => String(s.values.general?.type ?? '')}>
			{(galleryType) => (
				<Menu
					{...props}
					value={String(props.value ?? '')}
					galleryType={galleryType}
				/>
			)}
		</form.Subscribe>
	);
}

/**
 * @param {import('../fieldControlKinds').FieldControlContext} ctx
 */
export function renderMotionChoiceKind({
	control,
	controlId,
	label,
	value,
	onChange,
	disabled,
	help,
}) {
	return (
		<MotionChoiceKind
			control={control}
			controlId={controlId}
			label={label}
			value={value}
			onChange={onChange}
			disabled={disabled}
			help={help}
		/>
	);
}
