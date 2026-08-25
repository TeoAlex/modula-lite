/** Milestone 1 stub. */
export function useGalleryTypeChangeConfirm() {
	return {
		makeOnChange: (fieldApi) => (v) => fieldApi.handleChange(v),
		galleryTypeConfirmOpen: false,
		galleryTypeConfirmBusy: false,
		handleGalleryTypeConfirmCancel: () => {},
		handleGalleryTypeConfirm: () => {},
	};
}
