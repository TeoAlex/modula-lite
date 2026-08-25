/**
 * Renders schema-driven drill value summary (text + color swatches).
 */
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { useModulaAlbumsEditorConfig } from '../../../hooks/useModulaAlbumsEditorConfig';
import { getInstagramConnectionState } from '../../../platform/instagramRegistry';
import { resolveDrillSummaryParts } from './resolveDrillSummaryParts';

/**
 * @param {Object} props
 * @param {object} props.section Hub drill section
 * @param {Record<string, Record<string, unknown>>} props.values Form values
 */
export default function DrillValueSummary({ section, values }) {
	const summaryKind =
		typeof section?.summaryKind === 'string'
			? section.summaryKind.trim()
			: '';
	const needsInstagramConnection = summaryKind === 'instagram';
	const [instagramTick, setInstagramTick] = useState(0);

	useEffect(() => {
		if (!needsInstagramConnection) {
			return undefined;
		}
		const sync = () => setInstagramTick((n) => n + 1);
		window.addEventListener('modulaInstagramConnectionChanged', sync);
		window.addEventListener('modulaInstagramRegistered', sync);
		return () => {
			window.removeEventListener('modulaInstagramConnectionChanged', sync);
			window.removeEventListener('modulaInstagramRegistered', sync);
		};
	}, [needsInstagramConnection]);

	useModulaAlbumsEditorConfig();

	const parts = resolveDrillSummaryParts(section, values, {
		previewItems: [],
		bootstrapItems: [],
		instagramConnection: needsInstagramConnection
			? getInstagramConnectionState()
			: null,
		instagramTick,
	});

	if (!parts || parts.length === 0) {
		return null;
	}

	return (
		<span className="modula-settings-panel__drill-summary">
			{parts.map((part, i) => (
				<span
					key={`${part.type}-${i}`}
					className={`modula-settings-panel__drill-summary-part modula-settings-panel__drill-summary-part--${part.type}`}
				>
					{part.type === 'color' ? (
						<span
							className="modula-settings-panel__drill-summary-swatch"
							style={{ backgroundColor: part.value }}
							title={part.label || part.value}
							aria-hidden="true"
						/>
					) : (
						part.text
					)}
				</span>
			))}
		</span>
	);
}
