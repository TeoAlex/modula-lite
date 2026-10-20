/**
 * Media library tab: search, date and folder filters, a grid of images to
 * multi-select, and "Add N images". Images already in the gallery show but
 * cannot be picked.
 */
import { useMemo, useState } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Button, PlanBadge, Select, TextInput } from 'admin-ui';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import {
	useMediaFoldersQuery,
	useMediaLibraryQuery,
} from '../../query/useMediaLibraryQuery';
import { getTakeoverPreviewLibraryAttachmentIds } from '../../utils/getTakeoverPreviewLibraryAttachmentIds';
import { resolveFolderFilterAvailability } from './addMediaAvailability';
import {
	buildMediaFolderOptions,
	readMediaMonthOptions,
	toMediaLibraryItem,
} from './mediaLibraryQuery';

const SEARCH_DELAY_MS = 300;

const CheckMark = () => (
	<svg
		width="12"
		height="12"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth="3"
		strokeLinecap="round"
		strokeLinejoin="round"
		aria-hidden="true"
		focusable="false"
	>
		<path d="M5 12l5 5L20 7" />
	</svg>
);

/**
 * @param {Object}                  props
 * @param {boolean}                 props.busy  An add is running.
 * @param {(ids: number[]) => void} props.onAdd
 */
export default function AddMediaLibraryTab({ busy, onAdd }) {
	const config = useModulaSettingsEditorConfig();
	const folderFilter = resolveFolderFilterAvailability(config);
	const [search, setSearch] = useState('');
	const [month, setMonth] = useState('');
	const [folder, setFolder] = useState('');
	const [selectedIds, setSelectedIds] = useState(() => new Set());
	// Read once per open: the gallery does not change while the dialog is up.
	const [inGalleryIds] = useState(
		() => new Set(getTakeoverPreviewLibraryAttachmentIds())
	);
	const [monthOptions] = useState(() =>
		readMediaMonthOptions(window.wp?.media?.view?.settings)
	);
	const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);

	const library = useMediaLibraryQuery({
		search: debouncedSearch,
		month,
		folder,
		enabled: true,
	});
	const folders = useMediaFoldersQuery(folderFilter.available);
	const folderOptions = useMemo(
		() => buildMediaFolderOptions(folders.data),
		[folders.data]
	);

	const pages = library.data?.pages ?? [];
	const items = pages
		.flatMap((page) => page.rows)
		.map((row) => toMediaLibraryItem(row, inGalleryIds))
		.filter(Boolean);
	const total = pages[0]?.total ?? 0;
	const isFiltered =
		debouncedSearch.trim() !== '' || month !== '' || folder !== '';

	const toggle = (id) => {
		setSelectedIds((current) => {
			const next = new Set(current);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		});
	};

	return (
		<>
			<div className="modula-add-media__filters">
				<span className="modula-add-media__search">
					<TextInput
						type="search"
						aria-label={__(
							'Search media',
							'modula-best-grid-gallery'
						)}
						placeholder={__(
							'Search media…',
							'modula-best-grid-gallery'
						)}
						value={search}
						onChange={setSearch}
					/>
				</span>
				<Select
					aria-label={__('Date', 'modula-best-grid-gallery')}
					options={[
						{
							value: '',
							label: __('All dates', 'modula-best-grid-gallery'),
						},
						...monthOptions,
					]}
					value={month}
					onChange={setMonth}
				/>
				<FolderFilter
					availability={folderFilter}
					options={folderOptions}
					value={folder}
					onChange={setFolder}
				/>
				<span className="modula-add-media__count" role="status">
					{library.isSuccess
						? sprintf(
								/* translators: %d: number of media items */
								_n(
									'%d item',
									'%d items',
									total,
									'modula-best-grid-gallery'
								),
								total
							)
						: ''}
				</span>
			</div>

			<div className="modula-add-media__scroll">
				<LibraryMessage
					library={library}
					isEmpty={items.length === 0}
					isFiltered={isFiltered}
				/>
				<div className="modula-add-media__grid">
					{items.map((item) => (
						<LibraryItem
							key={item.id}
							item={item}
							selected={selectedIds.has(item.id)}
							onToggle={() => toggle(item.id)}
						/>
					))}
				</div>
				{library.hasNextPage ? (
					<div className="modula-add-media__more">
						<Button
							disabled={library.isFetchingNextPage}
							onClick={() => void library.fetchNextPage()}
						>
							{library.isFetchingNextPage
								? __('Loading…', 'modula-best-grid-gallery')
								: __('Load more', 'modula-best-grid-gallery')}
						</Button>
					</div>
				) : null}
			</div>

			<SelectionBar
				count={selectedIds.size}
				busy={busy}
				onClear={() => setSelectedIds(new Set())}
				onAdd={() => onAdd([...selectedIds])}
			/>
		</>
	);
}

/**
 * The folder filter. Without media folders it stays visible but disabled,
 * with the PRO pill that opens the upsell.
 *
 * @param {Object}                                             props
 * @param {ReturnType<typeof resolveFolderFilterAvailability>} props.availability
 * @param {{ value: string, label: string }[]}                 props.options
 * @param {string}                                             props.value
 * @param {(value: string) => void}                            props.onChange
 */
function FolderFilter({ availability, options, value, onChange }) {
	return (
		<span className="modula-add-media__folder">
			<Select
				aria-label={__('Folder', 'modula-best-grid-gallery')}
				disabled={!availability.available}
				options={[
					{
						value: '',
						label: __('All folders', 'modula-best-grid-gallery'),
					},
					{
						value: 'uncategorized',
						label: __('Uncategorized', 'modula-best-grid-gallery'),
					},
					...options,
				]}
				value={value}
				onChange={onChange}
			/>
			{availability.available ? null : (
				<PlanBadge
					plan={__('PRO', 'modula-best-grid-gallery')}
					tone="outline"
					lock
					aria-label={__(
						'Media folders need PRO. See plans (opens in a new tab)',
						'modula-best-grid-gallery'
					)}
					onClick={() =>
						window.open(
							availability.upsellHref,
							'_blank',
							'noopener,noreferrer'
						)
					}
				/>
			)}
		</span>
	);
}

/**
 * Loading, failure or empty-result line above the grid.
 *
 * @param {Object}                                  props
 * @param {ReturnType<typeof useMediaLibraryQuery>} props.library
 * @param {boolean}                                 props.isEmpty
 * @param {boolean}                                 props.isFiltered
 */
function LibraryMessage({ library, isEmpty, isFiltered }) {
	let message = '';
	if (library.isPending) {
		message = __('Loading media…', 'modula-best-grid-gallery');
	} else if (library.isError) {
		message = __(
			'The media library could not be loaded.',
			'modula-best-grid-gallery'
		);
	} else if (isEmpty && isFiltered) {
		message = __('Nothing matches your search', 'modula-best-grid-gallery');
	} else if (isEmpty) {
		message = __(
			'The media library has no images yet',
			'modula-best-grid-gallery'
		);
	}

	return message ? (
		<p className="modula-add-media__empty">{message}</p>
	) : null;
}

/**
 * One image: a checkbox button, disabled when it is already in the gallery.
 *
 * @param {Object}                                         props
 * @param {import('./mediaLibraryQuery').MediaLibraryItem} props.item
 * @param {boolean}                                        props.selected
 * @param {() => void}                                     props.onToggle
 */
function LibraryItem({ item, selected, onToggle }) {
	return (
		<button
			type="button"
			role="checkbox"
			className="modula-add-media__item"
			aria-checked={selected}
			aria-disabled={item.inGallery}
			aria-label={item.name || String(item.id)}
			onClick={item.inGallery ? undefined : onToggle}
		>
			<span className="modula-add-media__thumb">
				<img src={item.thumbUrl} alt="" loading="lazy" />
				{item.inGallery ? null : (
					<span className="modula-add-media__check">
						<CheckMark />
					</span>
				)}
			</span>
			<span className="modula-add-media__name">
				<span className="modula-add-media__name-text">{item.name}</span>
				{item.inGallery ? (
					<span className="modula-add-media__in-gallery">
						{__('· In gallery', 'modula-best-grid-gallery')}
					</span>
				) : null}
			</span>
		</button>
	);
}

/**
 * "N selected · Clear" and the Add button.
 *
 * @param {Object}     props
 * @param {number}     props.count
 * @param {boolean}    props.busy
 * @param {() => void} props.onClear
 * @param {() => void} props.onAdd
 */
function SelectionBar({ count, busy, onClear, onAdd }) {
	return (
		<div className="modula-add-media__footer">
			{count > 0 ? (
				<>
					<span className="modula-add-media__selected">
						{sprintf(
							/* translators: %d: number of selected images */
							_n(
								'%d selected',
								'%d selected',
								count,
								'modula-best-grid-gallery'
							),
							count
						)}
					</span>
					<Button variant="link" onClick={onClear}>
						{__('Clear', 'modula-best-grid-gallery')}
					</Button>
				</>
			) : null}
			<Button
				variant="primary"
				className="modula-add-media__add"
				disabled={busy || count === 0}
				onClick={onAdd}
			>
				{count > 0
					? sprintf(
							/* translators: %d: number of selected images */
							_n(
								'Add %d image',
								'Add %d images',
								count,
								'modula-best-grid-gallery'
							),
							count
						)
					: __('Add images', 'modula-best-grid-gallery')}
			</Button>
		</div>
	);
}
