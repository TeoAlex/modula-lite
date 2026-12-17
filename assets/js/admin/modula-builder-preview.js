/**
 * Builder preview: a page builder inserts the gallery HTML after the page has loaded, so the
 * gallery scripts have to be started on it, and stopped before the builder replaces it.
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

	/**
	 * @param {Element} container Element holding the injected gallery HTML.
	 */
	function init(container) {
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
