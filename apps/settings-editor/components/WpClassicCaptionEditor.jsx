/**
 * WordPress classic editor (TinyMCE + Quicktags) for image caption HTML — same pattern as Pro bulk editor.
 */
/* eslint-disable no-undef */
import { useEffect, useRef } from '@wordpress/element';

const TINYMCE_OPTIONS = {
	wpautop: false,
	forced_root_block: false,
	forced_br_newlines: true,
	force_p_newlines: false,
	plugins: 'lists link textcolor colorpicker',
	toolbar1:
		'bold italic underline strikethrough | bullist numlist | link unlink | forecolor backcolor',
	content_style:
		'a[data-mce-selected]{box-shadow:none!important;background-color:transparent!important;}',
};

/**
 * TinyMCE API differs by bundled version: WP may ship editors with `mode.set` (v5+) or only `setMode` (v4).
 *
 * @param {{ removed?: boolean, mode?: { set?: (m: string) => void }, setMode?: (m: string) => void } | null | undefined} editor
 * @param {boolean}                                                                                                       readOnly
 */
function setTinyMceReadOnly(editor, readOnly) {
	if (!editor || editor.removed) {
		return;
	}
	const mode = readOnly ? 'readonly' : 'design';
	try {
		if (editor.mode && typeof editor.mode.set === 'function') {
			editor.mode.set(mode);
			return;
		}
		if (typeof editor.setMode === 'function') {
			editor.setMode(mode);
		}
	} catch {
		// Non-fatal: caption remains editable if mode API is missing.
	}
}

/**
 * @param {Object}              props
 * @param {string}              props.editorInstanceKey Stable key per image row (e.g. `${storeIndex}-${attachmentId}`).
 * @param {string}              props.value             HTML caption.
 * @param {(v: string) => void} props.onChange
 * @param {boolean}             props.disabled
 * @param {string}              props.accessibleLabel   Same as visible field label (textarea aria-label).
 */
export default function WpClassicCaptionEditor({
	editorInstanceKey,
	value,
	onChange,
	disabled,
	accessibleLabel,
}) {
	const editorId = `modula-img-meta-caption-${editorInstanceKey}`;
	const onChangeRef = useRef(onChange);
	const disabledRef = useRef(disabled);
	const valueRef = useRef(value);
	onChangeRef.current = onChange;
	disabledRef.current = disabled;
	valueRef.current = value;

	useEffect(() => {
		if (!window.wp?.oldEditor) {
			return;
		}

		const textarea = document.getElementById(editorId);
		const initial =
			typeof valueRef.current === 'string' ? valueRef.current : '';
		if (textarea) {
			textarea.value = initial;
		}

		window.wp.oldEditor.initialize(editorId, {
			tinymce: {
				...TINYMCE_OPTIONS,
				setup: (editor) => {
					editor.on('init', () => {
						const html =
							typeof valueRef.current === 'string'
								? valueRef.current
								: '';
						editor.setContent(html);
						if (disabledRef.current) {
							setTinyMceReadOnly(editor, true);
						}
					});
					editor.on('change keyup paste input NodeChange', () => {
						if (disabledRef.current) {
							return;
						}
						onChangeRef.current(editor.getContent());
					});
				},
			},
			// Quicktags assumes a visible editor canvas; TabPanel keeps inactive tabs hidden, which
			// breaks QTags._init (undefined 'canvas'). Visual mode (TinyMCE) is enough for captions here.
			quicktags: false,
			mediaButtons: false,
		});

		const onQuickTagsInput = () => {
			if (disabledRef.current) {
				return;
			}
			const ta = document.getElementById(editorId);
			if (ta) {
				onChangeRef.current(ta.value);
			}
		};
		if (textarea) {
			textarea.addEventListener('input', onQuickTagsInput);
		}

		return () => {
			if (textarea) {
				textarea.removeEventListener('input', onQuickTagsInput);
			}
			if (window.wp?.oldEditor) {
				window.wp.oldEditor.remove(editorId);
			}
		};
	}, [editorId]);

	useEffect(() => {
		const ed = window.tinymce?.get(editorId);
		if (!ed || ed.removed) {
			const ta = document.getElementById(editorId);
			const next = typeof value === 'string' ? value : '';
			if (ta && ta.value !== next) {
				ta.value = next;
			}
			return;
		}
		const next = typeof value === 'string' ? value : '';
		if (ed.getContent() !== next) {
			ed.setContent(next);
		}
		setTinyMceReadOnly(ed, disabled);
	}, [value, disabled, editorId]);

	return (
		<textarea
			id={editorId}
			className="modula-image-metadata-modal__wp-caption-editor"
			aria-label={accessibleLabel}
			rows={6}
			style={{ width: '100%' }}
		/>
	);
}
