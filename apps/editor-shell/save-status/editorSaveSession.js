/**
 * Editor save session: one explicit editor save (ADR 0059) for the gallery
 * editor and the Albums editor.
 *
 * The editor names its parts' keys in save order, plus the order for the first
 * save of a never-saved document, and registers each part under its key. A
 * part reports whether it has unsaved changes and saves itself; after a
 * successful save its baseline is the state it sent, so edits made meanwhile
 * keep reporting unsaved changes. The session owns the order, skipping clean
 * parts, stopping at a failure and what Retry sends. It knows nothing about
 * galleries or albums.
 *
 * @package
 */

/** @typedef {import('./saveStatusModel').TakeoverSaveUiStatus} TakeoverSaveUiStatus */

/**
 * @typedef {Object} EditorSavePart
 * @property {string}              key               One of the session's order keys.
 * @property {() => boolean}       hasUnsavedChanges Whether the part differs from its saved baseline.
 * @property {() => Promise<void>} save              Writes the part; rejects on failure.
 */

/**
 * @typedef {Object} EditorSaveFailure
 * @property {string}  key   The part whose save rejected.
 * @property {unknown} error Its rejection reason.
 */

/**
 * @param {string[]} order
 * @param {string[]} firstSaveOrder
 * @throws {Error} When either order repeats a key or they list different keys.
 */
function assertSameParts(order, firstSaveOrder) {
	const keys = new Set(order);
	const isPermutation =
		keys.size === order.length &&
		new Set(firstSaveOrder).size === firstSaveOrder.length &&
		firstSaveOrder.length === order.length &&
		firstSaveOrder.every((key) => keys.has(key));
	if (!isPermutation) {
		throw new Error(
			'Editor save session: the first-save order must list each part of the order once.'
		);
	}
}

/**
 * @param {Object}        options
 * @param {string[]}      options.order          Part keys in save order for a saved document.
 * @param {string[]}      options.firstSaveOrder The same keys in save order for a never-saved document.
 * @param {() => boolean} options.isFirstSave    Asked when a save starts: whether the document was never saved.
 * @return {Object} The session: `registerPart`, `getStatus`, `getError`, `subscribe`, `notifyChange`, `save`, `retry`.
 */
export function createEditorSaveSession({
	order,
	firstSaveOrder,
	isFirstSave,
}) {
	assertSameParts(order, firstSaveOrder);

	/** @type {Map<string, EditorSavePart>} */
	const parts = new Map();
	const listeners = new Set();
	/** @type {Promise<TakeoverSaveUiStatus>|null} */
	let running = null;
	/** @type {EditorSaveFailure|null} */
	let failure = null;
	/** Keys from the failed part to the end of the failed run's order: what Retry sends. */
	let remaining = [];
	let publishedStatus = 'saved';

	function hasUnsavedChanges() {
		return Array.from(parts.values()).some((part) =>
			part.hasUnsavedChanges()
		);
	}

	/**
	 * @return {TakeoverSaveUiStatus} Saving during a run, error after a failed one, else whether any part is unsaved.
	 */
	function getStatus() {
		if (running) {
			return 'saving';
		}
		if (failure) {
			return 'error';
		}
		return hasUnsavedChanges() ? 'unsaved' : 'saved';
	}

	function publish() {
		const status = getStatus();
		if (status === publishedStatus) {
			return;
		}
		publishedStatus = status;
		listeners.forEach((listener) => listener());
	}

	/**
	 * Save the parts of `runOrder` that have unsaved changes, one after another.
	 * Each part is asked at its turn, so a part that gains changes before its
	 * turn is saved in this run.
	 *
	 * @param {string[]} runOrder
	 */
	async function run(runOrder) {
		for (const [index, key] of runOrder.entries()) {
			const part = parts.get(key);
			if (!part?.hasUnsavedChanges()) {
				continue;
			}
			try {
				await part.save();
			} catch (error) {
				failure = { key, error };
				remaining = runOrder.slice(index);
				return;
			}
		}
	}

	/**
	 * @param {string[]} runOrder
	 * @return {Promise<TakeoverSaveUiStatus>} The status after the run.
	 */
	function start(runOrder) {
		failure = null;
		remaining = [];
		running = run(runOrder).then(() => {
			running = null;
			publish();
			return getStatus();
		});
		publish();
		return running;
	}

	return {
		/**
		 * @param {EditorSavePart} part
		 * @return {() => void} Unregisters this part.
		 * @throws {Error} When the key is not in the order or already registered.
		 */
		registerPart(part) {
			if (!order.includes(part.key)) {
				throw new Error(
					`Editor save session: unknown part "${part.key}".`
				);
			}
			if (parts.has(part.key)) {
				throw new Error(
					`Editor save session: part "${part.key}" is already registered.`
				);
			}
			parts.set(part.key, part);
			publish();
			return () => {
				if (parts.get(part.key) === part) {
					parts.delete(part.key);
					publish();
				}
			};
		},
		getStatus,
		/** @return {EditorSaveFailure|null} The failure of the latest run, if it failed. */
		getError: () => failure,
		/**
		 * @param {() => void} listener Called when the status changes.
		 * @return {() => void} Unsubscribes.
		 */
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		/** A part calls this when its unsaved changes may have changed. */
		notifyChange: publish,
		/**
		 * Save every part with unsaved changes. During a running save, returns
		 * that save instead of starting another.
		 *
		 * @return {Promise<TakeoverSaveUiStatus>} The status after the run; never rejects.
		 */
		save() {
			if (running) {
				return running;
			}
			if (!hasUnsavedChanges()) {
				return Promise.resolve(getStatus());
			}
			return start(isFirstSave() ? firstSaveOrder : order);
		},
		/**
		 * After a failed save, save the failed part and the parts after it in
		 * that run's order, skipping any that no longer have unsaved changes.
		 *
		 * @return {Promise<TakeoverSaveUiStatus>} The status after the run; never rejects.
		 */
		retry() {
			if (running) {
				return running;
			}
			if (!failure) {
				return Promise.resolve(getStatus());
			}
			return start(remaining);
		},
	};
}
