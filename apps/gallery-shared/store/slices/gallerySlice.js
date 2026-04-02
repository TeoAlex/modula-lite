/**
 * Modula Gallery - Gallery slice
 * config, metadata, galleryId, fetchFunction
 *
 * @package
 */

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
	/** Grouped settings (v2 JSON). Source of truth. */
	settings: {},
	/** Flat config derived from settings for layout/UI. */
	config: {},
	metadata: {},
	galleryId: null,
	fetchFunction: null,
};

const gallerySlice = createSlice({
	name: 'gallery',
	initialState,
	reducers: {
		setGallery: (state, action) => {
			const { settings, config, metadata, galleryId, fetchFunction } =
				action.payload;
			if (settings !== undefined) {
				state.settings = settings;
			}
			if (config !== undefined) {
				state.config = config;
			}
			if (metadata !== undefined) {
				state.metadata = metadata;
			}
			if (galleryId !== undefined) {
				state.galleryId = galleryId;
			}
			if (fetchFunction !== undefined) {
				state.fetchFunction = fetchFunction;
			}
		},
	},
});

export const { setGallery } = gallerySlice.actions;
export default gallerySlice.reducer;
