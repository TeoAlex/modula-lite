import { useState } from '@wordpress/element';
import {
	Button,
	Modal,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { trimmedFolderName } from './folderTreeCrud';

/**
 * Name prompt for create/rename media folder.
 *
 * @param {Object}                                       props                       Props.
 * @param {string}                                       props.title                 Modal title.
 * @param {string}                                       props.confirmLabel          Confirm button label.
 * @param {string}                                       [props.initialName]         Starting name.
 * @param {Array<{ id: string, label: string }>}         [props.connections]         Storage connections for the optional picker.
 * @param {string}                                       [props.initialConnectionId] Preselected storage connection id.
 * @param {string}                                       [props.helpText]            Optional help under the name field (connection-locked create).
 * @param {(name: string, connectionId: string) => void} props.onSubmit              Submitted trimmed name and connection id.
 * @param {() => void}                                   props.onCancel              Dismiss handler.
 * @return {import('@wordpress/element').JSX.Element} Modal.
 */
export default function FolderNameDialog({
	title,
	confirmLabel,
	initialName = '',
	connections = [],
	initialConnectionId = '',
	helpText = '',
	onSubmit,
	onCancel,
}) {
	const [name, setName] = useState(initialName);
	const [connectionId, setConnectionId] = useState(
		typeof initialConnectionId === 'string' ? initialConnectionId : ''
	);
	const showPicker = Array.isArray(connections) && connections.length > 0;

	const submit = () => {
		const next = trimmedFolderName(name);
		if (!next) {
			return;
		}
		onSubmit(next, connectionId);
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
			{typeof helpText === 'string' && helpText !== '' ? (
				<p className="wpchill-folders-name-dialog__help">{helpText}</p>
			) : null}
			{showPicker ? (
				<div className="wpchill-folders-name-dialog__connection">
					<SelectControl
						label={__('Storage connection', 'wpchill-folders')}
						value={connectionId}
						options={[
							{
								label: __('Local WordPress', 'wpchill-folders'),
								value: '',
							},
							...connections.map((connection) => ({
								label: connection.label,
								value: connection.id,
							})),
						]}
						onChange={setConnectionId}
						__nextHasNoMarginBottom
					/>
				</div>
			) : null}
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
