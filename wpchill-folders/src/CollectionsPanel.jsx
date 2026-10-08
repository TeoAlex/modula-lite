/**
 * Collections list, or the locked Folders entitlement upsell.
 */

import { useCallback, useEffect, useState } from '@wordpress/element';
import { Button, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import {
	createCollectionRequest,
	labelCollectionRequest,
	listCollectionsRequest,
} from './collections';
import { foldersUpsell } from './foldersEntitlement';

/**
 * @param {Object}                             props                     Props.
 * @param {unknown}                            props.folders             Host Folders entitlement.
 * @param {string}                             [props.upsellUrl]         Locked-state link.
 * @param {number}                             [props.activeId]          Selected collection id.
 * @param {number[]}                           [props.selectedObjectIds] Grid selection.
 * @param {(id: number, name: string) => void} props.onSelect            Select a collection.
 * @param {() => void}                         [props.onLabeled]         After labels change.
 * @return {JSX.Element} Collections section.
 */
export default function CollectionsPanel({
	folders = false,
	upsellUrl = '',
	activeId = 0,
	selectedObjectIds = [],
	onSelect,
	onLabeled,
}) {
	const upsell = foldersUpsell({ folders, upsellUrl });
	const [collections, setCollections] = useState([]);
	const [name, setName] = useState('');
	const [error, setError] = useState('');

	const load = useCallback(async () => {
		const payload = await apiFetch(listCollectionsRequest());
		setCollections(Array.isArray(payload) ? payload : []);
	}, []);

	useEffect(() => {
		if (upsell.locked) {
			return;
		}
		load().catch(() => {
			setError(__('Could not load collections.', 'wpchill-folders'));
		});
	}, [load, upsell.locked]);

	if (upsell.locked) {
		return (
			<section className="wpchill-folders-collections wpchill-folders-collections--locked">
				<h2>{__('Collections', 'wpchill-folders')}</h2>
				<p>
					{__(
						'Collections, folder colors, and duplicate folder are locked.',
						'wpchill-folders'
					)}
				</p>
				{upsell.href ? (
					<Button
						variant="secondary"
						href={upsell.href}
						target="_blank"
					>
						{__('Learn more', 'wpchill-folders')}
					</Button>
				) : null}
			</section>
		);
	}

	const create = async () => {
		const trimmed = name.trim();
		if (!trimmed) {
			return;
		}
		setError('');
		try {
			await apiFetch(createCollectionRequest({ name: trimmed }));
			setName('');
			await load();
		} catch (err) {
			setError(__('Could not create collection.', 'wpchill-folders'));
		}
	};

	const addSelected = async (collectionId) => {
		const ids = selectedObjectIds.filter((id) => id > 0);
		if (!ids.length) {
			return;
		}
		setError('');
		try {
			await Promise.all(
				ids.map((objectId) =>
					apiFetch(labelCollectionRequest({ collectionId, objectId }))
				)
			);
			await load();
			if (typeof onLabeled === 'function') {
				onLabeled();
			}
		} catch (err) {
			setError(__('Could not add to collection.', 'wpchill-folders'));
		}
	};

	return (
		<section
			className="wpchill-folders-collections"
			aria-label={__('Collections', 'wpchill-folders')}
		>
			<h2>{__('Collections', 'wpchill-folders')}</h2>
			{error ? (
				<p className="wpchill-folders-collections__error" role="alert">
					{error}
				</p>
			) : null}
			<ul>
				{collections.map((collection) => {
					const id = Number(collection.id);
					return (
						<li key={id}>
							<button
								type="button"
								className={
									activeId === id ? 'is-active' : undefined
								}
								onClick={() =>
									onSelect(id, String(collection.name || ''))
								}
							>
								<span
									className="wpchill-folders-color-swatch"
									style={{
										backgroundColor:
											collection.color || 'transparent',
									}}
									aria-hidden="true"
								/>
								<span>{collection.name}</span>
								<span className="wpchill-folders-collections__count">
									{Number(collection.object_count) || 0}
								</span>
							</button>
							{selectedObjectIds.length > 0 ? (
								<Button
									variant="tertiary"
									onClick={() => addSelected(id)}
								>
									{__('Add selected', 'wpchill-folders')}
								</Button>
							) : null}
						</li>
					);
				})}
			</ul>
			<div className="wpchill-folders-collections__create">
				<TextControl
					label={__('New collection', 'wpchill-folders')}
					value={name}
					onChange={setName}
					__nextHasNoMarginBottom
				/>
				<Button variant="secondary" onClick={create}>
					{__('Add collection', 'wpchill-folders')}
				</Button>
			</div>
		</section>
	);
}
