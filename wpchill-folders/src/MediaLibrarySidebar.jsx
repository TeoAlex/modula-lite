import { useEffect, useState } from '@wordpress/element';
import { Spinner } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import FolderTree from './FolderTree';
import { applyFolderSelection } from './applyFolderSelection';
import {
	FOLDER_VIEW_ALL,
	FOLDER_VIEW_UNCATEGORIZED,
	parseFolderView,
	resolveFolderView,
} from './mediaLibraryView';

/**
 * @param {Object}                       props               Props.
 * @param {'all'|'uncategorized'|number} props.initialFolder Initial view.
 * @param {'grid'|'list'}                props.libraryMode   Media Library mode.
 * @return {import('@wordpress/element').JSX.Element} Sidebar navigation.
 */
export default function MediaLibrarySidebar({ initialFolder, libraryMode }) {
	const [status, setStatus] = useState('loading');
	const [tree, setTree] = useState([]);
	const [selected, setSelected] = useState(initialFolder);

	useEffect(() => {
		let cancelled = false;
		setStatus('loading');
		apiFetch({ path: '/wpchill-folders/v1/folders/tree' })
			.then((data) => {
				if (cancelled) {
					return;
				}
				const nextTree = Array.isArray(data) ? data : [];
				const resolved = resolveFolderView(initialFolder, nextTree);
				setTree(nextTree);
				setSelected(resolved);
				setStatus('ready');
				if (resolved !== parseFolderView(initialFolder)) {
					applyFolderSelection(resolved, libraryMode);
				}
			})
			.catch(() => {
				if (!cancelled) {
					setStatus('error');
				}
			});
		return () => {
			cancelled = true;
		};
	}, [initialFolder, libraryMode]);

	const onSelect = (view) => {
		setSelected(view);
		applyFolderSelection(view, libraryMode);
	};

	return (
		<nav
			className="wpchill-folders-sidebar__nav"
			aria-label={__('Media folders', 'wpchill-folders')}
		>
			<ul className="wpchill-folders-special-views">
				<li>
					<button
						type="button"
						className={
							selected === FOLDER_VIEW_ALL
								? 'wpchill-folders-tree__button is-selected'
								: 'wpchill-folders-tree__button'
						}
						aria-current={
							selected === FOLDER_VIEW_ALL ? 'true' : undefined
						}
						onClick={() => onSelect(FOLDER_VIEW_ALL)}
					>
						<span
							className="dashicons dashicons-admin-media"
							aria-hidden="true"
						/>
						<span className="wpchill-folders-tree__label">
							{__('All', 'wpchill-folders')}
						</span>
					</button>
				</li>
				<li>
					<button
						type="button"
						className={
							selected === FOLDER_VIEW_UNCATEGORIZED
								? 'wpchill-folders-tree__button is-selected'
								: 'wpchill-folders-tree__button'
						}
						aria-current={
							selected === FOLDER_VIEW_UNCATEGORIZED
								? 'true'
								: undefined
						}
						onClick={() => onSelect(FOLDER_VIEW_UNCATEGORIZED)}
					>
						<span
							className="dashicons dashicons-category"
							aria-hidden="true"
						/>
						<span className="wpchill-folders-tree__label">
							{__('Uncategorized', 'wpchill-folders')}
						</span>
					</button>
				</li>
			</ul>

			{status === 'loading' ? (
				<div className="wpchill-folders-sidebar__status" role="status">
					<Spinner />
					<span>
						{__('Loading media folders…', 'wpchill-folders')}
					</span>
				</div>
			) : null}

			{status === 'error' ? (
				<p className="wpchill-folders-sidebar__status" role="alert">
					{__('Could not load media folders.', 'wpchill-folders')}
				</p>
			) : null}

			{status === 'ready' && tree.length === 0 ? (
				<p className="wpchill-folders-sidebar__status">
					{__('No media folders yet.', 'wpchill-folders')}
				</p>
			) : null}

			{status === 'ready' && tree.length > 0 ? (
				<FolderTree
					nodes={tree}
					selected={selected}
					onSelect={onSelect}
				/>
			) : null}
		</nav>
	);
}
