/* global jQuery */
/**
 * Builder preview: a page builder inserts the gallery HTML after the page has loaded, so the
 * gallery scripts have to be started on it, and stopped before the builder replaces it. Both
 * gallery scripts relayout by themselves when their root changes width.
 *
 * window.ModulaBuilderPreview.init( container ) / .destroy( container )
 */
(function ($, window) {
	// Beta galleries: the visitor renderer mounts them.
	const betaGallerySelector = '.modula-gallery-modern';

	/**
	 * @param {jQuery} $gallery A classic gallery root.
	 */
	function destroyClassicGallery($gallery) {
		const instance = $gallery.data('plugin_modulaGallery');

		if (instance) {
			instance.destroy();
			$gallery.removeData('plugin_modulaGallery');
		}
	}

	/**
	 * Start the classic gallery script on each root, from the root's own config.
	 *
	 * @param {jQuery} $galleries Classic gallery roots.
	 */
	function initClassicGalleries($galleries) {
		if ('function' !== typeof $.fn.modulaGallery) {
			return;
		}

		$galleries.each(function () {
			const $gallery = $(this);

			destroyClassicGallery($gallery);
			$gallery.modulaGallery($gallery.data('config'));
		});
	}

	// Events that open the lightbox or follow a link. Divi selects a module on mousedown and
	// mouseup, so it needs none of them.
	const activationEvents = ['click', 'keydown', 'keypress'];

	/**
	 * Stop a click, Enter or Space on its way down, before the gallery's own listeners see it.
	 *
	 * @param {Event} event Event inside a builder container.
	 */
	function blockActivation(event) {
		if ('click' !== event.type && 'Enter' !== event.key && ' ' !== event.key) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
	}

	/**
	 * @param {Element} container Element holding the injected gallery HTML.
	 */
	function init(container) {
		// Adding the same listener twice keeps one, so init() can run again on new HTML.
		activationEvents.forEach((type) =>
			container.addEventListener(type, blockActivation, true)
		);

		const $galleries = $(container).find('.modula-gallery');

		initClassicGalleries($galleries.not(betaGallerySelector));

		if (
			$galleries.filter(betaGallerySelector).length > 0 &&
			'function' === typeof window.ModulaGalleryInit
		) {
			window.ModulaGalleryInit();
		}
	}

	/**
	 * @param {Element} container Element whose gallery HTML is about to be replaced or removed.
	 */
	function destroy(container) {
		activationEvents.forEach((type) =>
			container.removeEventListener(type, blockActivation, true)
		);
		$(container)
			.find('.modula-gallery')
			.each(function () {
				const $gallery = $(this);

				if (!$gallery.is(betaGallerySelector)) {
					destroyClassicGallery($gallery);
					return;
				}
				if ('function' === typeof window.ModulaGalleryDestroy) {
					window.ModulaGalleryDestroy(this);
				}
			});
	}

	window.ModulaBuilderPreview = { init, destroy };
})(jQuery, window);
