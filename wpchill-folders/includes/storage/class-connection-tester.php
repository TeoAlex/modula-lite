<?php
/**
 * Probe whether storage connection credentials can reach the bucket.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Interface Connection_Tester
 */
interface Connection_Tester {

	/**
	 * @param array $connection Connection fields (endpoint, region, keys, bucket).
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function test( array $connection );
}
