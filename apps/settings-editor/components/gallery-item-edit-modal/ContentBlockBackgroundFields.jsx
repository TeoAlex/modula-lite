/**
 * Content block background image + overlay controls (shared by edit modals).
 */
import { useEffect } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import {
	BaseControl,
	RangeControl,
	SelectControl,
} from '@wordpress/components';
import {
	DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY,
	normalizeBlockBackgroundImageId,
} from 'gallery-shared/utils/contentBlockBackground';
import MediaAttachmentControl from '../field/MediaAttachmentControl';
import { useWpMediaAttachmentQuery } from '../../query/useWpMediaAttachmentQuery';

const MEDIA_CONTROL = {
	libraryType: 'image',
	mediaFrameTitle: __('Choose background image', 'modula-best-grid-gallery'),
	selectButtonLabel: __('Select image', 'modula-best-grid-gallery'),
	replaceButtonLabel: __('Replace image', 'modula-best-grid-gallery'),
	removeButtonLabel: __('Remove image', 'modula-best-grid-gallery'),
};

/**
 * @param {Object}   props
 * @param {Object}   props.state
 * @param {Function} props.setState `(updater) => void` or field patch helper
 * @param {boolean}  props.disabled
 * @param {string}   props.editorId
 */
export default function ContentBlockBackgroundFields({
	state,
	setState,
	disabled,
	editorId,
}) {
	const imageId = normalizeBlockBackgroundImageId(
		state.blockBackgroundImageId
	);
	const { data: media } = useWpMediaAttachmentQuery(imageId, {
		enabled: Boolean(imageId),
	});
	const resolvedUrl =
		media && typeof media.source_url === 'string' ? media.source_url : '';

	useEffect(() => {
		if (!imageId) {
			if (state.blockBackgroundImageUrl) {
				setState((prev) => ({
					...prev,
					blockBackgroundImageUrl: '',
				}));
			}
			return;
		}
		if (
			resolvedUrl &&
			resolvedUrl !== String(state.blockBackgroundImageUrl || '')
		) {
			setState((prev) => ({
				...prev,
				blockBackgroundImageUrl: resolvedUrl,
			}));
		}
	}, [imageId, resolvedUrl, setState, state.blockBackgroundImageUrl]);

	const sizeOptions = [
		{
			label: __('Cover', 'modula-best-grid-gallery'),
			value: 'cover',
		},
		{
			label: __('Contain', 'modula-best-grid-gallery'),
			value: 'contain',
		},
		{
			label: __('Auto', 'modula-best-grid-gallery'),
			value: 'auto',
		},
	];

	const positionOptions = [
		{ label: __('Center', 'modula-best-grid-gallery'), value: 'center' },
		{ label: __('Top', 'modula-best-grid-gallery'), value: 'top' },
		{ label: __('Bottom', 'modula-best-grid-gallery'), value: 'bottom' },
		{ label: __('Left', 'modula-best-grid-gallery'), value: 'left' },
		{ label: __('Right', 'modula-best-grid-gallery'), value: 'right' },
		{
			label: __('Top left', 'modula-best-grid-gallery'),
			value: 'top left',
		},
		{
			label: __('Top right', 'modula-best-grid-gallery'),
			value: 'top right',
		},
		{
			label: __('Bottom left', 'modula-best-grid-gallery'),
			value: 'bottom left',
		},
		{
			label: __('Bottom right', 'modula-best-grid-gallery'),
			value: 'bottom right',
		},
	];

	const repeatOptions = [
		{
			label: __('No repeat', 'modula-best-grid-gallery'),
			value: 'no-repeat',
		},
		{ label: __('Repeat', 'modula-best-grid-gallery'), value: 'repeat' },
		{
			label: __('Repeat horizontally', 'modula-best-grid-gallery'),
			value: 'repeat-x',
		},
		{
			label: __('Repeat vertically', 'modula-best-grid-gallery'),
			value: 'repeat-y',
		},
	];

	return (
		<div className="modula-content-block-edit__background-image">
			<BaseControl
				id={`${editorId}-bg-image`}
				label={__('Background image', 'modula-best-grid-gallery')}
				help={__(
					'Optional. The tile background color tints the image as an overlay.',
					'modula-best-grid-gallery'
				)}
			>
				<MediaAttachmentControl
					value={imageId || 0}
					onChange={(nextId) => {
						const id = normalizeBlockBackgroundImageId(nextId);
						setState((prev) => ({
							...prev,
							blockBackgroundImageId: id,
							blockBackgroundImageUrl: id
								? prev.blockBackgroundImageUrl || ''
								: '',
							blockBackgroundOverlayOpacity:
								prev.blockBackgroundOverlayOpacity ??
								DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY,
						}));
					}}
					disabled={disabled}
					control={MEDIA_CONTROL}
				/>
			</BaseControl>
			{imageId ? (
				<div className="modula-content-block-edit__background-image-controls">
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={__(
							'Color overlay opacity',
							'modula-best-grid-gallery'
						)}
						help={sprintf(
							/* translators: %d: opacity percentage. */
							__(
								'How strongly the tile background color covers the image (%d%%).',
								'modula-best-grid-gallery'
							),
							Number(state.blockBackgroundOverlayOpacity) || 0
						)}
						value={
							Number(state.blockBackgroundOverlayOpacity) ||
							DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY
						}
						onChange={(next) =>
							setState((prev) => ({
								...prev,
								blockBackgroundOverlayOpacity:
									typeof next === 'number'
										? next
										: DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY,
							}))
						}
						min={0}
						max={100}
						disabled={disabled}
					/>
					<div className="modula-content-block-edit__background-image-grid">
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={__(
								'Background size',
								'modula-best-grid-gallery'
							)}
							value={state.blockBackgroundSize}
							options={sizeOptions}
							onChange={(blockBackgroundSize) =>
								setState((prev) => ({
									...prev,
									blockBackgroundSize,
								}))
							}
							disabled={disabled}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={__(
								'Background position',
								'modula-best-grid-gallery'
							)}
							value={state.blockBackgroundPosition}
							options={positionOptions}
							onChange={(blockBackgroundPosition) =>
								setState((prev) => ({
									...prev,
									blockBackgroundPosition,
								}))
							}
							disabled={disabled}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={__(
								'Background repeat',
								'modula-best-grid-gallery'
							)}
							value={state.blockBackgroundRepeat}
							options={repeatOptions}
							onChange={(blockBackgroundRepeat) =>
								setState((prev) => ({
									...prev,
									blockBackgroundRepeat,
								}))
							}
							disabled={disabled}
						/>
					</div>
				</div>
			) : null}
		</div>
	);
}
