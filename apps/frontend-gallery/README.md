# Modula Frontend Gallery

React-based implementation of the Modula gallery frontend. Uses **@wordpress/element** for React and createRoot (no separate react/react-dom dependency). State is managed with Redux Toolkit (RTK); **RTK Query** is used for server-side pagination and filtering ([RTK Query overview](https://redux-toolkit.js.org/rtk-query/overview)). Client-side pagination/filtering uses sync actions and the `useGalleryActions` hook; no thunks.

## Data flow

- **Baseline (initial phase):** Items and config come from the DOM. PHP prints a JSON object in a `<script type="application/json">` tag next to the gallery; we read it once and **preload the store**. No API call on first paint.
- **Later phase:** When API endpoints exist, RTK Query is used only for **subsequent** server-side operations (go to page, load more, apply filter). The same `getItems` endpoint can then call the REST API instead of (or in addition to) an optional `fetchFunction` from the shortcode.

## Structure

```
apps/frontend-gallery/
├── index.js                 # Entry point
├── core/
│   ├── Gallery.js          # Main Gallery class
│   ├── StateManager.js     # State management
│   ├── DataManager.js     # Data management (single source of truth)
│   ├── PaginationManager.js # Pagination (client & server-side)
│   ├── FilterManager.js    # Filtering (client & server-side)
│   └── LayoutManager.js    # Layout factory
├── layouts/
│   └── BaseLayout.js       # Base layout class
└── utils/
    ├── helpers.js          # Helper functions
    ├── data-loader.js      # Loads data from JS object
    └── initializer.js      # Auto-initialization logic
```

## Building

### Development

```bash
npm run start:frontend-gallery
```

### Production

```bash
npm run build:frontend-gallery
```

## Usage

The gallery will auto-initialize on page load by looking for elements with the class `.modula.modula-gallery` and a JS data object.

### Data Structure (Single Source of Truth)

The gallery expects a JavaScript object containing all gallery data. This should be outputted near the gallery element in a `<script>` tag:

```html
<script type="application/json" data-modula-gallery-id="modula-123">
	{
		"config": {
			"type": "creative-gallery",
			"gutter": 10,
			"height": 800
			// ... other config options
		},
		"items": [
			{
				"id": 1,
				"src": "image.jpg",
				"title": "Image Title",
				"caption": "Image Caption",
				"categories": ["category1", "category2"]
				// ... other item properties
			}
		],
		"metadata": {
			// Additional metadata
		},
		"pagination": {
			"enabled": true,
			"mode": "page", // "page" or "infinite-scroll"
			"type": "client", // "client" or "server"
			"perPage": 12,
			"currentPage": 1
		},
		"filtering": {
			"enabled": true,
			"type": "client", // or "server"
			"activeFilters": [],
			"availableFilters": []
		},
		"fetchFunction": null // Function for server-side operations
	}
</script>
<div class="modula modula-gallery" id="modula-123">
	<!-- Gallery HTML -->
</div>
```

### Manual Initialization

```javascript
import Gallery from './apps/frontend-gallery';

const element = document.querySelector('.modula-gallery');
const gallery = new Gallery(element, {
	// Options can override data from JS object
	config: {
		/* ... */
	},
	items: [
		/* ... */
	],
	fetchFunction: async (params) => {
		/* ... */
	},
});
```

### Pagination

Pagination supports two modes: **page-based** and **infinite-scroll**.

#### Page-Based Pagination

```javascript
const gallery = new Gallery(element);
const pagination = gallery.getPaginationManager();

if (pagination && !pagination.isInfiniteScroll()) {
	// Go to specific page
	await pagination.goToPage(2);

	// Next page
	await pagination.nextPage();

	// Previous page
	await pagination.previousPage();

	// Set items per page
	await pagination.setPerPage(24);

	// Get pagination state
	const state = pagination.getState();
}
```

#### Infinite Scroll

```javascript
const gallery = new Gallery(element);

// Infinite scroll auto-loads when user scrolls near the bottom
// You can also manually trigger loading:

// Check if there are more items
if (gallery.hasMore()) {
	// Load more items
	await gallery.loadMore();
}

// Check if currently loading
if (gallery.isLoading()) {
	console.log('Loading more items...');
}

// Get pagination manager for more control
const pagination = gallery.getPaginationManager();
if (pagination && pagination.isInfiniteScroll()) {
	// Check if has more
	const hasMore = pagination.hasMore();

	// Manually load more
	await pagination.loadMore();
}
```

### Filtering

```javascript
const gallery = new Gallery(element);
const filterManager = gallery.getFilterManager();

if (filterManager) {
	// Apply filter
	await filterManager.applyFilter('category', 'nature');

	// Apply multiple filters
	await filterManager.applyFilter('tag', 'landscape');

	// Remove filter
	await filterManager.removeFilter('category');

	// Clear all filters
	await filterManager.clearFilters();

	// Get active filters
	const activeFilters = filterManager.getActiveFilters();
}
```

### Server-Side Operations

For server-side pagination or filtering, provide a `fetchFunction`:

```javascript
const gallery = new Gallery(element, {
	fetchFunction: async (params) => {
		// params.type: 'pagination' or 'filter'
		// params.mode: 'page' or 'infinite-scroll' (for pagination)
		// params.page: current page number
		// params.perPage: items per page
		// params.filters: active filters array

		const response = await fetch('/wp-json/modula/v1/gallery/123', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(params),
		});

		const data = await response.json();

		// For page-based pagination
		if (params.mode === 'page') {
			return {
				items: data.items,
				pagination: {
					currentPage: data.currentPage,
					totalPages: data.totalPages,
					totalItems: data.totalItems,
					perPage: data.perPage,
				},
			};
		}

		// For infinite scroll
		if (params.mode === 'infinite-scroll') {
			return {
				items: data.items,
				pagination: {
					currentPage: data.currentPage,
					hasMore: data.hasMore, // Important: indicate if more items available
					totalItems: data.totalItems,
					perPage: data.perPage,
				},
			};
		}
	},
});
```

### Destroy Gallery

```javascript
import { destroyGallery } from './apps/frontend-gallery';

destroyGallery(galleryElement);
```

## Architecture

- **Gallery**: Main class that orchestrates the gallery functionality
- **StateManager**: Manages gallery state using Map for performance
- **DataManager**: Single source of truth for gallery data (items, config, metadata)
- **PaginationManager**: Handles both client-side and server-side pagination
- **FilterManager**: Handles both client-side and server-side filtering
- **LayoutManager**: Factory pattern for different layout types
- **Helpers**: Utility functions for common operations
- **DataLoader**: Loads gallery data from JS object near gallery element
- **Initializer**: Handles automatic initialization and cleanup

## Features

### ✅ Implemented

- Single source of truth (JS object data)
- **Page-based pagination** (client & server-side)
- **Infinite scroll pagination** (client & server-side)
- Client-side filtering (by category, tag, search, custom properties)
- Server-side filtering (with fetch function)
- Auto-initialization
- Event system
- State management
- IntersectionObserver for automatic infinite scroll loading

### 🚧 Next Steps

1. Implement specific layout types (Creative, Custom Grid, Masonry, etc.)
2. Add lightbox integration
3. Add lazy loading support
4. Add social sharing functionality
5. Add responsive breakpoint handling
6. Add UI components for pagination controls
7. Add UI components for filter controls
