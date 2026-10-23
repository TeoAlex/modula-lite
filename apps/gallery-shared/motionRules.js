/**
 * Public Motion-rules surface for `gallery-shared`: what a stored
 * `motion.*` choice plays, shared by the gallery runtime and the editor's
 * Motion menus so both resolve a choice with one implementation. Import from
 * `gallery-shared/motionRules` in gallery-editor; unlike the `preview` barrel
 * it loads no components, so editor unit tests can import it.
 *
 * @package
 */

export {
	MOTION_AUTO,
	MOTION_CUSTOM,
	getMotionRecommendation,
	resolveMotionChoice,
} from './motion/motionRuntime';
