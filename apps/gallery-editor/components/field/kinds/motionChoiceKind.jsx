/**
 * The Motion tab's Entrance and Hover menus (`motion.entrance`,
 * `motion.hover`): a menu select of the catalog's choices for the gallery
 * type, with the recommendation first. The Entrance menu adds a replay
 * button, and plays the option the pointer or focus reaches on the canvas
 * (peek). The Hover menu adds Customize, which opens the hover builder on the
 * preset the choice plays.
 */
import { useEffect, useRef } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, PlanBadge } from 'admin-ui';
import { requestEntranceReplay } from 'gallery-shared/preview';
import { getMotionChoiceLabel } from '../../../data/animationCatalog';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import {
	entranceToReplay,
	getMotionChoiceOptions,
	hoverPresetToPlay,
	playHoverChoiceInBuilder,
} from '../../../logic/motionChoice';
import { useHoverBuilderPanel } from '../../hover-effect-builder/useHoverBuilderPanel';
import SelectMenuControl from '../SelectMenuControl';
import { ControlHelp, describedByHelp } from './ControlHelp';

/** The hover preset that plays nothing, so it has nothing to customize. */
const NO_HOVER = 'none';

/** A highlighted Entrance option plays once the pointer rests on it (the design's peek delay). */
const PEEK_DELAY_MS = 250;

/** The artboard's replay arrow. */
const ReplayIcon = () => (
	<svg
		width="16"
		height="16"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth="1.8"
		strokeLinecap="round"
		strokeLinejoin="round"
		aria-hidden="true"
		focusable="false"
	>
		<path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
		<path d="M3 3v5h5" />
	</svg>
);

/**
 * @param {Object}                    props
 * @param {Object}                    props.control       `field.control` (`motionKind`: `entrance` or `hover`).
 * @param {string}                    props.controlId
 * @param {string}                    props.label
 * @param {string}                    props.value         Stored choice.
 * @param {string}                    props.galleryType   `general.type`.
 * @param {Function}                  props.onChange
 * @param {boolean}                   props.disabled
 * @param {string|undefined}          props.help
 * @param {Function}                  [props.onChosen]    Runs after a choice is written.
 * @param {Function}                  [props.onHighlight] Receives the option the pointer or focus reaches.
 * @param {Function}                  [props.onClose]     Runs when the open menu closes.
 * @param {import('react').ReactNode} [props.action]      Button joined to the menu's end.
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
	onHighlight,
	onClose,
	action,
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

	const menu = (
		<SelectMenuControl
			id={controlId}
			label={label}
			value={value}
			groups={[{ id: 'default', options }]}
			onChange={(next) => {
				onChange(next);
				onChosen?.();
			}}
			onHighlight={onHighlight}
			onOpenChange={(open) => {
				if (!open) {
					onClose?.();
				}
			}}
			disabled={disabled}
			describedBy={describedByHelp(controlId, help)}
		/>
	);

	return (
		<>
			{action ? (
				<div className="modula-settings-panel__entrance-picker">
					{menu}
					{action}
				</div>
			) : (
				menu
			)}
			<ControlHelp help={help} controlId={controlId} />
		</>
	);
}

/**
 * The Entrance menu. Its replay button plays the chosen entrance again on the
 * canvas, while the choice animates; a highlighted option plays once the
 * pointer or focus rests on it (peek). A new choice plays by itself
 * (`useGalleryEntrance` in the preview).
 *
 * @param {Object} props See `MotionChoiceMenu`.
 */
function MotionEntranceMenu(props) {
	const peekTimerRef = useRef(0);
	const cancelPeek = () => window.clearTimeout(peekTimerRef.current);
	useEffect(() => cancelPeek, []);

	const peek = (choice) => {
		cancelPeek();
		peekTimerRef.current = window.setTimeout(
			() => requestEntranceReplay(choice),
			PEEK_DELAY_MS
		);
	};
	const replayable = entranceToReplay(props.value, props.galleryType);
	const replayLabel = sprintf(
		/* translators: %s: name of the entrance animation. */
		__('Replay %s', 'modula-best-grid-gallery'),
		getMotionChoiceLabel('entrance', replayable)
	);

	return (
		<MotionChoiceMenu
			{...props}
			onClose={cancelPeek}
			onHighlight={peek}
			action={
				replayable !== '' ? (
					<button
						type="button"
						className="modula-settings-panel__entrance-replay"
						aria-label={replayLabel}
						title={replayLabel}
						disabled={props.disabled}
						onClick={() => requestEntranceReplay()}
					>
						<ReplayIcon />
					</button>
				) : null
			}
		/>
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

/** The menu of each Motion kind (`control.motionKind`); an unknown kind renders nothing. */
const MENU_BY_KIND = {
	entrance: MotionEntranceMenu,
	hover: MotionHoverMenu,
};

/**
 * @param {Object} props See `MotionChoiceMenu`, without `galleryType`.
 */
function MotionChoiceKind(props) {
	const { form } = useGallerySettingsFormBundle();
	const Menu = MENU_BY_KIND[props.control.motionKind];
	if (!Menu) {
		return null;
	}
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
