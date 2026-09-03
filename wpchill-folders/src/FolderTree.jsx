/**
 * Nested media folder tree from REST GET /folders/tree.
 *
 * @param {Object}                       props          Props.
 * @param {Array}                        props.nodes    Tree nodes.
 * @param {'all'|'uncategorized'|number} props.selected Selected view.
 * @param {(view: number) => void}       props.onSelect Select handler.
 * @return {import('@wordpress/element').JSX.Element|null} Nested list, or null.
 */
export default function FolderTree({ nodes, selected, onSelect }) {
	if (!Array.isArray(nodes) || nodes.length === 0) {
		return null;
	}

	return (
		<ul className="wpchill-folders-tree">
			{nodes.map((node) => {
				const id = Number(node.id);
				const isSelected = selected === id;
				const children = Array.isArray(node.children)
					? node.children
					: [];

				return (
					<li key={id} className="wpchill-folders-tree__node">
						<button
							type="button"
							className={
								isSelected
									? 'wpchill-folders-tree__button is-selected'
									: 'wpchill-folders-tree__button'
							}
							aria-current={isSelected ? 'true' : undefined}
							onClick={() => onSelect(id)}
						>
							<span
								className="dashicons dashicons-category"
								aria-hidden="true"
							/>
							<span className="wpchill-folders-tree__label">
								{node.name}
							</span>
						</button>
						{children.length > 0 ? (
							<FolderTree
								nodes={children}
								selected={selected}
								onSelect={onSelect}
							/>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}
