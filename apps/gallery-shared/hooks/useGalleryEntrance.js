/**
 * The gallery's entrance (Motion → Entrance and Speed): each item plays it
 * once, as it enters view. It stays off for visitors whose device asks for
 * less motion, whatever the gallery's reduced-motion setting
 * (`shouldSuppressGalleryMotion`), and on phones when Animate on phones is
 * off. The loading effects are the entrance's `custom`
 * choice and keep their CSS runtime (GalleryDynamicStyle).
 *
 * An item waits hidden (`data-modula-entrance="pending"`, styled in
 * apps/frontend-gallery/_gallery-shell.scss) until it enters view, so it
 * never shows before its entrance starts.
 *
 * In the settings-editor preview a new choice or speed plays at once on the
 * shown items, and the editor can ask for a replay or a peek
 * (`requestEntranceReplay`).
 *
 * @package
 */

import { useEffect, useLayoutEffect, useRef } from '@wordpress/element';
import { ENTRANCE_REPLAY_EVENT } from '../motion/entranceReplay';
import {
	galleryTypeOf,
	getEntranceTracks,
	getMotionSpeedScale,
	resolveGalleryEntrance,
	resolveMotionChoice,
} from '../motion/motionRuntime';
import { cancelEntrance, playEntrance } from '../motion/playEntrance';
import { isSettingsEditorPreview } from '../utils/displayContext';
import { shouldSuppressGalleryMotion } from '../utils/reducedMotion';
import { resolveResponsiveDevice } from '../utils/resolvePreviewViewport';

const ENTRANCE_STATE_ATTR = 'data-modula-entrance';
const PENDING = 'pending';
const PLAYED = 'played';

/**
 * @param {HTMLElement} host Gallery React host.
 * @return {HTMLElement[]} The gallery's items, without items nested in an item (a Polaroid print's inner tile).
 */
function findTiles(host) {
	return [...host.querySelectorAll('.modula-item')].filter((tile) => {
		const outer = tile.parentElement?.closest('.modula-item');
		return !outer || !host.contains(outer);
	});
}

/**
 * @param {Object|null|undefined} settings Grouped settings.
 * @param {Object|null|undefined} config
 * @param {Object|null|undefined} metadata
 * @return {boolean} The entrance may play here: not on a device that asks for less motion (visitors only), and not on a phone with Animate on phones off.
 */
function canPlayEntrance(settings, config, metadata) {
	if (shouldSuppressGalleryMotion(metadata)) {
		return false;
	}
	return (
		settings?.motion?.phones !== false ||
		resolveResponsiveDevice(config) !== 'mobile'
	);
}

/**
 * Plays an entrance on every shown item at once, from its start.
 *
 * @param {HTMLElement|null}                                  host
 * @param {import('../motion/motionRuntime').EntranceTrack[]} tracks
 * @param {number}                                            speedScale
 */
function replayEntrance(host, tracks, speedScale) {
	if (!host || tracks.length === 0) {
		return;
	}
	const tiles = findTiles(host).filter(
		(tile) => tile.getClientRects().length > 0
	);
	for (const tile of tiles) {
		cancelEntrance(tile);
		tile.setAttribute(ENTRANCE_STATE_ATTR, PLAYED);
	}
	playEntrance(tiles, tracks, speedScale);
}

/**
 * @param {import('react').RefObject<HTMLElement|null>} hostRef
 * @param {Object}                                      settings Grouped settings.
 * @param {Object}                                      config
 * @param {Object}                                      metadata
 */
export function useGalleryEntrance(hostRef, settings, config, metadata) {
	const presetId = resolveGalleryEntrance(settings);
	const speedScale = getMotionSpeedScale(settings?.motion?.speed);
	const allowed = canPlayEntrance(settings, config, metadata);
	const preview = isSettingsEditorPreview(metadata);
	const galleryType = galleryTypeOf(settings);

	// Before paint, so an item never shows before its entrance.
	useLayoutEffect(() => {
		const host = hostRef.current;
		const tracks = getEntranceTracks(presetId);
		if (
			!host ||
			!allowed ||
			tracks.length === 0 ||
			typeof window.IntersectionObserver !== 'function'
		) {
			return undefined;
		}

		const inView = new window.IntersectionObserver((entries) => {
			const entering = entries
				.filter((entry) => entry.isIntersecting)
				.map((entry) => entry.target);
			entering.forEach((tile) => inView.unobserve(tile));
			const pending = entering.filter(
				(tile) => tile.getAttribute(ENTRANCE_STATE_ATTR) === PENDING
			);
			pending.forEach((tile) =>
				tile.setAttribute(ENTRANCE_STATE_ATTR, PLAYED)
			);
			playEntrance(pending, tracks, speedScale);
		});
		// Layouts mount their items later (lazy chunks, pages, filters).
		const armNewTiles = () => {
			for (const tile of findTiles(host)) {
				if (tile.hasAttribute(ENTRANCE_STATE_ATTR)) {
					continue;
				}
				tile.setAttribute(ENTRANCE_STATE_ATTR, PENDING);
				inView.observe(tile);
			}
		};
		const mounted = new window.MutationObserver(armNewTiles);
		armNewTiles();
		mounted.observe(host, { childList: true, subtree: true });

		return () => {
			mounted.disconnect();
			inView.disconnect();
			host.querySelectorAll(
				`[${ENTRANCE_STATE_ATTR}="${PENDING}"]`
			).forEach((tile) => tile.removeAttribute(ENTRANCE_STATE_ATTR));
		};
	}, [hostRef, presetId, speedScale, allowed]);

	// Preview: a new entrance or speed plays at once on the shown items.
	const shownKeyRef = useRef(null);
	useEffect(() => {
		const key = `${presetId}:${speedScale}`;
		const previous = shownKeyRef.current;
		shownKeyRef.current = key;
		if (!preview || !allowed || previous === null || previous === key) {
			return;
		}
		replayEntrance(
			hostRef.current,
			getEntranceTracks(presetId),
			speedScale
		);
	}, [hostRef, preview, allowed, presetId, speedScale]);

	// Preview: the editor's replay button and its peek.
	useEffect(() => {
		if (!preview || !allowed) {
			return undefined;
		}
		const onReplay = (event) => {
			const choice = event.detail?.entrance;
			const played =
				typeof choice === 'string'
					? resolveMotionChoice('entrance', choice, galleryType)
					: presetId;
			replayEntrance(
				hostRef.current,
				getEntranceTracks(played),
				speedScale
			);
		};
		window.addEventListener(ENTRANCE_REPLAY_EVENT, onReplay);
		return () => {
			window.removeEventListener(ENTRANCE_REPLAY_EVENT, onReplay);
		};
	}, [hostRef, preview, allowed, presetId, speedScale, galleryType]);
}
