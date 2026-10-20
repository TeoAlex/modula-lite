/**
 * The shell has no status bar any more. The Albums editor (Pro) still imports
 * `StatusBar` until it moves to the new shell (editor redesign ticket 16);
 * this keeps that build working and renders nothing. Delete it with the
 * Albums import.
 *
 * @return {null} Nothing.
 */
export default function AlbumsStatusBarShim() {
	return null;
}
