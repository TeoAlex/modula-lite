/**
 * Listen for the folders media-folder host action and create a bound gallery (Pro)
 * or open the Pro upsell modal (Lite).
 */
(function ($) {
	'use strict';

	var ROW_ACTION_EVENT = 'wpchill-folders-row-action';
	var config = window.modulaBoundGallery || {};

	/**
	 * @param {string} upsell Upsell modal slug.
	 * @return {void}
	 */
	function openUpsellModal(upsell) {
		if (!config.ajaxUrl || typeof $ === 'undefined') {
			return;
		}

		$.get(
			config.ajaxUrl,
			{
				action: 'modula_modal-' + upsell + '_upgrade',
			},
			function (html) {
				$('body').addClass('modal-open');
				$('body').append(html);

				var $overlay = $('.modula-modal__overlay.' + upsell);
				$overlay.find('.modula-modal__dismiss').on('click', function () {
					$overlay.remove();
					$('body').removeClass('modal-open');
				});
			}
		);
	}

	/**
	 * @param {number|string} folderId Media folder id.
	 * @return {void}
	 */
	function createBoundGallery(folderId) {
		if (!config.ajaxUrl) {
			return;
		}

		$.post(
			config.ajaxUrl,
			{
				action: 'modula_bound_gallery_create_from_media_folder',
				nonce: config.nonce,
				folder_id: folderId,
			}
		)
			.done(function (response) {
				var editUrl =
					response &&
					response.success &&
					response.data &&
					response.data.editUrl
						? response.data.editUrl
						: '';
				if (editUrl) {
					window.location.href = editUrl;
					return;
				}
				if (
					response &&
					!response.success &&
					response.data &&
					response.data.upsell
				) {
					openUpsellModal('bound-gallery');
				}
			})
			.fail(function (xhr) {
				var data = xhr && xhr.responseJSON && xhr.responseJSON.data;
				if (data && data.upsell) {
					openUpsellModal('bound-gallery');
				}
			});
	}

	window.addEventListener(ROW_ACTION_EVENT, function (event) {
		var detail = event && event.detail ? event.detail : {};
		if (detail.actionId !== config.actionId) {
			return;
		}
		if (detail.slot !== 'media_folder') {
			return;
		}

		if (!config.isPro) {
			openUpsellModal('bound-gallery');
			return;
		}

		createBoundGallery(detail.targetId);
	});
})(window.jQuery);
