import { useState } from '@wordpress/element';
import { Button, Modal, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { trimmedFolderName } from './folderTreeCrud';

/**
 * Name prompt for create/rename media folder.
 *
 * @param {Object}            props              Props.
 * @param {string}            props.title        Modal title.
 * @param {string}            props.confirmLabel Confirm button label.
 * @param {string}            [props.initialName] Starting name.
 * @param {(name: string) => void} props.onSubmit Submitted trimmed name.
 * @param {() => void}        props.onCancel     Dismiss handler.
 * @return {import('@wordpress/element').JSX.Element} Modal.
 */
export default function FolderNameDialog({
	title,
	confirmLabel,
	initialName = '',
	onSubmit,
	onCancel,
}) {
	const [name, setName] = useState(initialName);

	const submit = () => {
		const next = trimmedFolderName(name);
		if (!next) {
			return;
		}
		onSubmit(next);
	};

	return (
		<Modal title={title} onRequestClose={onCancel}>
			<TextControl
				label={__('Name', 'wpchill-folders')}
				value={name}
				onChange={setName}
				autoComplete="off"
				onKeyDown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault();
						submit();
					}
				}}
			/>
			<div className="wpchill-folders-name-dialog__actions">
				<Button variant="tertiary" onClick={onCancel}>
					{__('Cancel', 'wpchill-folders')}
				</Button>
				<Button
					variant="primary"
					onClick={submit}
					disabled={!trimmedFolderName(name)}
				>
					{confirmLabel}
				</Button>
			</div>
		</Modal>
	);
}
