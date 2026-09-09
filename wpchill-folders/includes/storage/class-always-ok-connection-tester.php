<?php
/**
 * Test double: connection always succeeds.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Always_Ok_Connection_Tester
 */
final class Always_Ok_Connection_Tester implements Connection_Tester {

	/**
	 * {@inheritdoc}
	 */
	public function test( array $connection ) {
		unset( $connection );
		return true;
	}
}
