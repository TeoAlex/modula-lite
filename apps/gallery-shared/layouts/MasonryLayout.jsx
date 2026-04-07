/**
 * Modula Gallery - Masonry layout (react-responsive-masonry)
 *
 * @package
 */

import { Fragment } from '@wordpress/element';
import { useSelector } from 'react-redux';
import Masonry from 'react-responsive-masonry';
import GalleryItem from '../components/GalleryItem';
import EditorPreviewPageBreakDivider from '../components/EditorPreviewPageBreakDivider';
import {
	galleryItemRowKey,
	splitItemsOnEditorPageBreaks,
} from '../utils/editorPreviewPageBreaks';

function masonryGutterProp(raw) {
	if (raw === null || raw === '') {
		return undefined;
	}
	if (typeof raw === 'string') {
		return raw;
	}
	const n = Number(raw);
	return Number.isFinite(n) ? `${n}px` : undefined;
}

export default function MasonryLayout() {
	const items = useSelector((state) => state.items.items);
	const config = useSelector((state) => state.gallery.config);
	const columnsCount = config?.columns || 3;
	const gutter = masonryGutterProp(config?.gutter);

	const chunks = splitItemsOnEditorPageBreaks(items);

	if (chunks.length <= 1) {
		return (
			<Masonry
				className="modula-items modula-masonry-react"
				columnsCount={columnsCount}
				gutter={gutter}
			>
				{Array.isArray(chunks[0]) &&
					chunks[0].map((item, idx) => (
						<GalleryItem
							key={galleryItemRowKey(item, idx)}
							itemData={item}
							config={config}
						/>
					))}
			</Masonry>
		);
	}

	return (
		<div className="modula-masonry-react-pages">
			{chunks.map((chunk, ci) => (
				<Fragment key={ci}>
					{ci > 0 ? <EditorPreviewPageBreakDivider /> : null}
					<Masonry
						className="modula-items modula-masonry-react"
						columnsCount={columnsCount}
						gutter={gutter}
					>
						{chunk.map((item, idx) => (
							<GalleryItem
								key={galleryItemRowKey(item, idx)}
								itemData={item}
								config={config}
							/>
						))}
					</Masonry>
				</Fragment>
			))}
		</div>
	);
}
