import { useEffect, useRef, useState } from '@wordpress/element';
import { useForm } from '@tanstack/react-form';
import { usePatchGallerySettingsV2Mutation } from '../query/usePatchGallerySettingsV2Mutation';
import { buildPatchPayload } from '../logic/buildPatchPayload';
import { collectPatchValidationErrors } from '../logic/collectPatchValidationErrors';

export function cloneGroupedSettings(data) {
	return data ? JSON.parse(JSON.stringify(data)) : {};
}

/**
 * Coerce legacy / empty Speed Up strings to schema defaults.
 *
 * @param {Record<string, Record<string, unknown>>} grouped
 */
export function normalizeGroupedDefaults(grouped) {
	if (!grouped.performance || typeof grouped.performance !== 'object') {
		return;
	}
	const p = grouped.performance;
	const keys = [
		'enableOptimization',
		'thumbnailOptimization',
		'lightboxOptimization',
	];
	for (const k of keys) {
		const v = p[k];
		if (v === '' || v === null || v === undefined) {
			p[k] = 'default';
		}
	}
}

/**
 * TanStack Form over grouped v2 settings; PATCH minimal diff vs server baseline.
 *
 * @param {Record<string, Record<string, unknown>>} groupedPayload Initial / server data.
 * @param {number}                                  galleryId      Post ID.
 */
export function useGallerySettingsForm(groupedPayload, galleryId) {
	const initial = cloneGroupedSettings(groupedPayload);
	normalizeGroupedDefaults(initial);
	const baselineRef = useRef(initial);
	const lastServerSerializedRef = useRef('');
	const patchMutation = usePatchGallerySettingsV2Mutation(galleryId);
	const [clientError, setClientError] = useState('');
	const [showAdvanced, setShowAdvanced] = useState(false);

	const form = useForm({
		defaultValues: initial,
		onSubmit: async ({ value }) => {
			setClientError('');
			const patch = buildPatchPayload(value, baselineRef.current);
			if (Object.keys(patch).length === 0) {
				return;
			}
			const clientErrors = collectPatchValidationErrors(patch, value);
			if (clientErrors.length > 0) {
				setClientError(clientErrors.join('\n'));
				return;
			}
			await patchMutation.mutateAsync(patch);
		},
	});

	useEffect(() => {
		const next = cloneGroupedSettings(groupedPayload);
		normalizeGroupedDefaults(next);
		const serialized = JSON.stringify(next);
		if (serialized === lastServerSerializedRef.current) {
			return;
		}
		lastServerSerializedRef.current = serialized;
		baselineRef.current = next;
		setClientError('');
		form.reset(next);
	}, [groupedPayload, form]);

	return {
		form,
		patchMutation,
		clientError,
		setClientError,
		showAdvanced,
		setShowAdvanced,
		baselineRef,
		lastServerSerializedRef,
	};
}
