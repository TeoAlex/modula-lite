<?php
/**
 * CLI seam tests: gallery item file URL is not a stored catalog field (ADR 0022).
 *
 * php scripts/test-gallery-item-file-url.php
 *
 * @package Modula
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function modula_gallery_item_file_url_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

require_once dirname( __DIR__ ) . '/includes/v2/images/class-adapter.php';

use Modula\V2\Images\Adapter;

$stripped = Adapter::strip_bootstrap_only_row_keys(
	array(
		'id'          => 1456,
		'width'       => 2,
		'url'         => 'https://example.test/wp-content/uploads/2026/09/stale.jpg',
		'src'         => 'https://example.test/wp-content/uploads/2026/09/stale.jpg',
		'thumbnail'   => 'https://example.test/wp-content/uploads/2026/09/stale-150x150.jpg',
		'video_thumbnail' => 'https://example.test/poster.jpg',
	)
);

modula_gallery_item_file_url_assert(
	1456 === (int) $stripped['id'] && 2 === (int) $stripped['width'],
	'catalog chrome (id, span) survives strip'
);
modula_gallery_item_file_url_assert(
	! array_key_exists( 'url', $stripped )
		&& ! array_key_exists( 'src', $stripped )
		&& ! array_key_exists( 'thumbnail', $stripped ),
	'gallery item file URL keys are not persisted on a catalog row'
);
modula_gallery_item_file_url_assert(
	isset( $stripped['video_thumbnail'] ) && 'https://example.test/poster.jpg' === $stripped['video_thumbnail'],
	'video poster stays on the catalog row'
);

$unwrapped = Adapter::unwrap_items(
	array(
		'format'  => Adapter::STORAGE_FORMAT,
		'version' => Adapter::STORAGE_VERSION,
		'items'   => array(
			array(
				'id'  => 99,
				'url' => 'https://example.test/wp-content/uploads/old.jpg',
			),
		),
	)
);

modula_gallery_item_file_url_assert(
	isset( $unwrapped[0]['id'] ) && 99 === (int) $unwrapped[0]['id'],
	'catalog read keeps attachment id'
);
modula_gallery_item_file_url_assert(
	! isset( $unwrapped[0]['url'] ),
	'catalog read drops a stale stored file URL'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll gallery item file URL catalog tests passed.\n";
exit( 0 );
