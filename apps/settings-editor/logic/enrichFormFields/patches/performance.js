import { __ } from '@wordpress/i18n';
import {
	COMPRESSION_LEVEL_LABELS,
	ENABLE_OPTIMIZATION_LABELS,
} from '../../../constants/speedupOptions';

export function patchPerformanceControls(field) {
	const { groupedPath } = field;
	if (groupedPath === 'performance.enableOptimization') {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			if (ENABLE_OPTIMIZATION_LABELS[k]) {
				optionLabels[k] = ENABLE_OPTIMIZATION_LABELS[k];
			}
		}
		return {
			...field,
			control: { ...field.control, optionLabels },
		};
	}
	if (
		groupedPath === 'performance.thumbnailOptimization' ||
		groupedPath === 'performance.lightboxOptimization'
	) {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			if (COMPRESSION_LEVEL_LABELS[k]) {
				optionLabels[k] = COMPRESSION_LEVEL_LABELS[k];
			}
		}
		return {
			...field,
			control: { ...field.control, optionLabels },
		};
	}
	if (groupedPath === 'performance.modulaSpeedHelp') {
		return {
			...field,
			control: { kind: 'speedupHelp' },
		};
	}
	return field;
}
