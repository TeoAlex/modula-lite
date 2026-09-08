/**
 * Folders settings — storage connections UI.
 */

import { useEffect, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { __, sprintf } from '@wordpress/i18n';
import {
	Button,
	Notice,
	SelectControl,
	Spinner,
	TextControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- ConfirmDialog is required for entire-library offload.
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import {
	CREATE_BUCKET_VALUE,
	applyBucketSelection,
	bucketDropdownOptions,
	bucketsFromPayload,
	connectionsFromPayload,
	connectionsPath,
	emptyConnectionForm,
	validateConnectionFields,
} from './storageConnections';
import { runLibraryOffloadBatches } from './libraryOffload';

/**
 * @param {{ restUrl: string }} props Props.
 * @return {JSX.Element} Folders storage settings screen.
 */
export default function StorageSettingsApp({ restUrl }) {
	const [connections, setConnections] = useState([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [testing, setTesting] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const [editingId, setEditingId] = useState(null);
	const [form, setForm] = useState(emptyConnectionForm());
	const [showForm, setShowForm] = useState(false);
	const [offloadConnectionId, setOffloadConnectionId] = useState('');
	const [offloadConfirmOpen, setOffloadConfirmOpen] = useState(false);
	const [offloading, setOffloading] = useState(false);
	const [buckets, setBuckets] = useState([]);
	const [bucketsLoaded, setBucketsLoaded] = useState(false);
	const [bucketsError, setBucketsError] = useState('');
	const [loadingBuckets, setLoadingBuckets] = useState(false);
	const [creating, setCreating] = useState(false);
	const [createName, setCreateName] = useState('');
	const [createError, setCreateError] = useState('');
	const [creatingBucket, setCreatingBucket] = useState(false);

	const resetBucketPicker = (seedBucket = '') => {
		setBuckets(seedBucket ? [seedBucket] : []);
		setBucketsLoaded(false);
		setBucketsError('');
		setLoadingBuckets(false);
		setCreating(false);
		setCreateName('');
		setCreateError('');
		setCreatingBucket(false);
	};

	const credentialData = () => {
		const data = {
			endpoint: form.endpoint,
			region: form.region,
			access_key: form.access_key,
			secret_key: form.secret_key,
		};
		if (editingId) {
			data.id = editingId;
		}
		return data;
	};

	const load = async () => {
		setLoading(true);
		setError('');
		try {
			const payload = await apiFetch({
				url: connectionsPath(restUrl),
				method: 'GET',
			});
			const next = connectionsFromPayload(payload);
			setConnections(next);
			setOffloadConnectionId((current) => {
				if (next.some((row) => row.id === current)) {
					return current;
				}
				return next[0] ? next[0].id : '';
			});
		} catch (err) {
			setError(
				err?.message ||
					__('Could not load storage connections.', 'wpchill-folders')
			);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		load();
		// eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only load
	}, []);

	const openCreate = () => {
		setEditingId(null);
		setForm(emptyConnectionForm());
		resetBucketPicker();
		setShowForm(true);
		setNotice('');
		setError('');
	};

	const openEdit = (connection) => {
		setEditingId(connection.id);
		setForm(
			emptyConnectionForm({
				endpoint: connection.endpoint,
				region: connection.region,
				access_key: connection.access_key,
				secret_key: '',
				bucket: connection.bucket,
			})
		);
		resetBucketPicker(connection.bucket);
		setShowForm(true);
		setNotice('');
		setError('');
	};

	const onChange = (key) => (value) => {
		setForm((prev) => ({ ...prev, [key]: value }));
		if (
			key === 'endpoint' ||
			key === 'region' ||
			key === 'access_key' ||
			key === 'secret_key'
		) {
			setBuckets(form.bucket ? [form.bucket] : []);
			setBucketsLoaded(false);
			setBucketsError('');
			setCreating(false);
			setCreateError('');
		}
	};

	const onSave = async (event) => {
		event.preventDefault();
		const validation = validateConnectionFields(form, {
			requireSecret: !editingId,
		});
		if (validation) {
			setError(validation);
			return;
		}

		setSaving(true);
		setError('');
		setNotice('');
		try {
			if (editingId) {
				await apiFetch({
					url: connectionsPath(restUrl, editingId),
					method: 'PATCH',
					data: form,
				});
				setNotice(__('Storage connection updated.', 'wpchill-folders'));
			} else {
				await apiFetch({
					url: connectionsPath(restUrl),
					method: 'POST',
					data: form,
				});
				setNotice(__('Storage connection saved.', 'wpchill-folders'));
			}
			setShowForm(false);
			setEditingId(null);
			setForm(emptyConnectionForm());
			resetBucketPicker();
			await load();
		} catch (err) {
			setError(
				err?.message ||
					__('Could not save storage connection.', 'wpchill-folders')
			);
		} finally {
			setSaving(false);
		}
	};

	const onDelete = async (connection) => {
		// eslint-disable-next-line no-alert -- intentional confirm before destructive delete
		if (
			!window.confirm(
				__('Delete this storage connection?', 'wpchill-folders')
			)
		) {
			return;
		}
		setError('');
		setNotice('');
		try {
			await apiFetch({
				url: connectionsPath(restUrl, connection.id),
				method: 'DELETE',
			});
			setNotice(__('Storage connection deleted.', 'wpchill-folders'));
			if (editingId === connection.id) {
				setShowForm(false);
				setEditingId(null);
			}
			await load();
		} catch (err) {
			setError(
				err?.message ||
					__(
						'Could not delete storage connection.',
						'wpchill-folders'
					)
			);
		}
	};

	const onTest = async () => {
		const validation = validateConnectionFields(form, {
			requireSecret: !editingId,
		});
		if (validation) {
			setError(validation);
			return;
		}

		setTesting(true);
		setError('');
		setNotice('');
		try {
			const data = { ...form };
			if (editingId) {
				data.id = editingId;
			}
			await apiFetch({
				url: connectionsPath(restUrl, 'test'),
				method: 'POST',
				data,
			});
			setNotice(__('Connection test succeeded.', 'wpchill-folders'));
		} catch (err) {
			setError(
				err?.message || __('Connection test failed.', 'wpchill-folders')
			);
		} finally {
			setTesting(false);
		}
	};

	const onLoadBuckets = async () => {
		const validation = validateConnectionFields(form, {
			requireSecret: !editingId,
			requireBucket: false,
		});
		if (validation) {
			setError(validation);
			return;
		}

		setLoadingBuckets(true);
		setBucketsError('');
		setCreateError('');
		try {
			const payload = await apiFetch({
				url: connectionsPath(restUrl, 'buckets'),
				method: 'POST',
				data: credentialData(),
			});
			setBuckets(bucketsFromPayload(payload));
			setBucketsLoaded(true);
			setBucketsError('');
			setCreating(false);
		} catch (err) {
			setBucketsError(
				err?.message || __('Could not list buckets.', 'wpchill-folders')
			);
			setBucketsLoaded(true);
		} finally {
			setLoadingBuckets(false);
		}
	};

	const onCreateBucket = async () => {
		const name = String(createName || '').trim();
		if (!name) {
			setCreateError(__('Bucket name is required.', 'wpchill-folders'));
			return;
		}

		const validation = validateConnectionFields(form, {
			requireSecret: !editingId,
			requireBucket: false,
		});
		if (validation) {
			setCreateError(validation);
			return;
		}

		setCreatingBucket(true);
		setCreateError('');
		try {
			const payload = await apiFetch({
				url: connectionsPath(restUrl, 'create-bucket'),
				method: 'POST',
				data: {
					...credentialData(),
					bucket: name,
				},
			});
			const created =
				payload && typeof payload.bucket === 'string'
					? payload.bucket
					: name;
			setBuckets((prev) =>
				prev.includes(created) ? prev : [...prev, created]
			);
			setForm((prev) => ({ ...prev, bucket: created }));
			setCreating(false);
			setCreateName('');
			setCreateError('');
			setBucketsError('');
			setBucketsLoaded(true);
		} catch (err) {
			setCreateError(
				err?.message ||
					__('Could not create bucket.', 'wpchill-folders')
			);
		} finally {
			setCreatingBucket(false);
		}
	};

	const hasBucket = String(form.bucket || '').trim() !== '';
	const showBucketDropdown = !bucketsError && (editingId || bucketsLoaded);
	const listedOptions = bucketDropdownOptions(buckets, {
		storedBucket: form.bucket,
		createLabel: __('Create bucket', 'wpchill-folders'),
	});
	const bucketOptions =
		!hasBucket && !creating
			? [
					{
						label: __('Select a bucket', 'wpchill-folders'),
						value: '',
					},
					...listedOptions,
				]
			: listedOptions;

	return (
		<div className="wpchill-folders-storage-settings">
			<p className="description">
				{__(
					'Connect S3-compatible storage. Credentials stay on this Folders screen.',
					'wpchill-folders'
				)}
			</p>

			{error ? (
				<Notice
					status="error"
					isDismissible
					onRemove={() => setError('')}
				>
					{error}
				</Notice>
			) : null}
			{notice ? (
				<Notice
					status="success"
					isDismissible
					onRemove={() => setNotice('')}
				>
					{notice}
				</Notice>
			) : null}

			{loading ? (
				<Spinner />
			) : (
				<>
					<table className="widefat striped wpchill-folders-storage-settings__table">
						<thead>
							<tr>
								<th>{__('Bucket', 'wpchill-folders')}</th>
								<th>{__('Region', 'wpchill-folders')}</th>
								<th>{__('Endpoint', 'wpchill-folders')}</th>
								<th>{__('Actions', 'wpchill-folders')}</th>
							</tr>
						</thead>
						<tbody>
							{connections.length === 0 ? (
								<tr>
									<td colSpan={4}>
										{__(
											'No storage connections yet.',
											'wpchill-folders'
										)}
									</td>
								</tr>
							) : (
								connections.map((connection) => (
									<tr key={connection.id}>
										<td>{connection.bucket}</td>
										<td>{connection.region}</td>
										<td>{connection.endpoint || '—'}</td>
										<td>
											<Button
												variant="link"
												onClick={() =>
													openEdit(connection)
												}
											>
												{__('Edit', 'wpchill-folders')}
											</Button>
											{' | '}
											<Button
												variant="link"
												isDestructive
												onClick={() =>
													onDelete(connection)
												}
											>
												{__(
													'Delete',
													'wpchill-folders'
												)}
											</Button>
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>

					<p>
						<Button variant="secondary" onClick={openCreate}>
							{__('Add storage connection', 'wpchill-folders')}
						</Button>
					</p>
				</>
			)}

			{showForm ? (
				<form
					className="wpchill-folders-storage-settings__form"
					onSubmit={onSave}
				>
					<h2>
						{editingId
							? __('Edit storage connection', 'wpchill-folders')
							: __('Add storage connection', 'wpchill-folders')}
					</h2>
					<TextControl
						label={__('Endpoint', 'wpchill-folders')}
						help={__(
							'Optional for AWS. Required for R2, Spaces, B2, MinIO, and other S3-compatible providers.',
							'wpchill-folders'
						)}
						value={form.endpoint}
						onChange={onChange('endpoint')}
					/>
					<TextControl
						label={__('Region', 'wpchill-folders')}
						value={form.region}
						onChange={onChange('region')}
					/>
					<TextControl
						label={__('Access key', 'wpchill-folders')}
						value={form.access_key}
						onChange={onChange('access_key')}
						autoComplete="off"
					/>
					<TextControl
						label={__('Secret key', 'wpchill-folders')}
						type="password"
						help={
							editingId
								? __(
										'Leave blank to keep the current secret.',
										'wpchill-folders'
									)
								: undefined
						}
						value={form.secret_key}
						onChange={onChange('secret_key')}
						autoComplete="new-password"
					/>
					<p className="wpchill-folders-storage-settings__actions">
						<Button
							variant="secondary"
							onClick={onLoadBuckets}
							isBusy={loadingBuckets}
							disabled={
								loadingBuckets || saving || creatingBucket
							}
						>
							{__('Load buckets', 'wpchill-folders')}
						</Button>
					</p>
					<p className="description">
						{__(
							'Load buckets after entering credentials to choose an existing bucket or create one.',
							'wpchill-folders'
						)}
					</p>
					{bucketsError ? (
						<>
							<Notice status="error" isDismissible={false}>
								{bucketsError}
							</Notice>
							<TextControl
								label={__('Bucket name', 'wpchill-folders')}
								help={__(
									'Listing buckets failed. Enter a bucket name to save anyway.',
									'wpchill-folders'
								)}
								value={form.bucket}
								onChange={onChange('bucket')}
							/>
						</>
					) : null}
					{showBucketDropdown ? (
						<>
							<SelectControl
								label={__('Bucket', 'wpchill-folders')}
								value={
									creating ? CREATE_BUCKET_VALUE : form.bucket
								}
								options={bucketOptions}
								onChange={(value) => {
									const next = applyBucketSelection(value, {
										bucket: form.bucket,
									});
									setCreating(next.creating);
									setCreateError('');
									if (!next.creating) {
										setForm((prev) => ({
											...prev,
											bucket: next.bucket,
										}));
									}
								}}
								__nextHasNoMarginBottom
							/>
							{creating ? (
								<div className="wpchill-folders-storage-settings__create-bucket">
									{createError ? (
										<Notice
											status="error"
											isDismissible={false}
										>
											{createError}
										</Notice>
									) : null}
									<TextControl
										label={__(
											'New bucket name',
											'wpchill-folders'
										)}
										value={createName}
										onChange={setCreateName}
									/>
									<Button
										variant="secondary"
										onClick={onCreateBucket}
										isBusy={creatingBucket}
										disabled={
											creatingBucket ||
											saving ||
											loadingBuckets
										}
									>
										{__('Create bucket', 'wpchill-folders')}
									</Button>
								</div>
							) : null}
						</>
					) : null}
					<p className="wpchill-folders-storage-settings__actions">
						<Button
							variant="primary"
							type="submit"
							isBusy={saving}
							disabled={saving || !hasBucket}
						>
							{__('Save connection', 'wpchill-folders')}
						</Button>
						<Button
							variant="secondary"
							onClick={onTest}
							isBusy={testing}
							disabled={testing || saving || !hasBucket}
						>
							{__('Test connection', 'wpchill-folders')}
						</Button>
						<Button
							variant="tertiary"
							onClick={() => {
								setShowForm(false);
								setEditingId(null);
								resetBucketPicker();
							}}
							disabled={saving || testing || creatingBucket}
						>
							{__('Cancel', 'wpchill-folders')}
						</Button>
					</p>
				</form>
			) : null}

			{!loading && connections.length > 0 ? (
				<section className="wpchill-folders-storage-settings__offload">
					<h2>{__('Library offload', 'wpchill-folders')}</h2>
					<p className="description">
						{__(
							'Copy existing Media Library attachments onto a storage connection. Local originals are removed after a successful copy.',
							'wpchill-folders'
						)}
					</p>
					{connections.length > 1 ? (
						<SelectControl
							label={__('Storage connection', 'wpchill-folders')}
							value={offloadConnectionId}
							options={connections.map((connection) => ({
								label: connection.bucket || connection.id,
								value: connection.id,
							}))}
							onChange={setOffloadConnectionId}
							disabled={offloading}
							__nextHasNoMarginBottom
						/>
					) : null}
					<p className="wpchill-folders-storage-settings__actions">
						<Button
							variant="secondary"
							onClick={() => setOffloadConfirmOpen(true)}
							disabled={!offloadConnectionId || offloading}
							isBusy={offloading}
						>
							{__('Offload entire library', 'wpchill-folders')}
						</Button>
					</p>
					<ConfirmDialog
						isOpen={offloadConfirmOpen}
						confirmButtonText={__(
							'Offload entire library',
							'wpchill-folders'
						)}
						onConfirm={async () => {
							if (!offloadConnectionId) {
								setOffloadConfirmOpen(false);
								return;
							}
							setOffloading(true);
							setError('');
							setNotice('');
							try {
								const totals = await runLibraryOffloadBatches(
									apiFetch,
									offloadConnectionId,
									{ scope: 'library' }
								);
								setNotice(
									sprintf(
										/* translators: 1: offloaded count, 2: skipped count, 3: failed count */
										__(
											'Offloaded %1$d. Skipped %2$d already on storage. %3$d failed.',
											'wpchill-folders'
										),
										totals.offloaded,
										totals.skipped,
										totals.failed
									)
								);
								setOffloadConfirmOpen(false);
							} catch (err) {
								setError(
									err?.message ||
										__(
											'Could not offload the Media Library.',
											'wpchill-folders'
										)
								);
								setOffloadConfirmOpen(false);
							} finally {
								setOffloading(false);
							}
						}}
						onCancel={() => setOffloadConfirmOpen(false)}
					>
						{__(
							'Offload the entire Media Library onto this storage connection? Local originals are removed after a successful copy. This cannot be undone from the organizer.',
							'wpchill-folders'
						)}
					</ConfirmDialog>
				</section>
			) : null}
		</div>
	);
}
