<?php
/** Focused real-provider library offload and guarded cloud delete checks. */
use Modula\V2\Abilities\Revision;
use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Folders_Controller;
use WPChill\Folders\Rest\Folder_Transfers_Controller;
use WPChill\Folders\Rest\Cloud_Delete_Controller;
use WPChill\Folders\Storage\Folder_Transfer_State;
use WPChill\Folders\Storage\Option_Provider_Map_Repository;
use WPChill\Folders\Storage\S3_Compatible_Object_Store;
if ( ! defined( 'WP_CLI' ) || ! WP_CLI || $state['run'] !== $run ) { exit( 1 ); }
function modula_cloud_assert( $ok, $message ) { if ( ! $ok ) { throw new RuntimeException( $message ); } }
function modula_cloud_call( $name, $input ) {
	$abilities = wp_get_abilities();
	modula_cloud_assert( isset( $abilities[ 'modula/' . $name ] ), 'Missing ability: ' . $name );
	return $abilities[ 'modula/' . $name ]->execute( $input );
}
function modula_cloud_retain_resource( array &$state, string $key, int $id ): void {
	global $wpdb;
	$state['controlled_retained_ids'][] = $id;

	$updated = update_option( $key, $state, false );
	// update_option() may return before querying, so record which query the error belongs to.
	$last_query = strtok( (string) $wpdb->last_query, ' ' ) . ' ' . ( false !== strpos( (string) $wpdb->last_query, $key ) ? 'lock' : 'other' );
	$error      = $wpdb->last_error;
	$stored     = get_option( $key );
	if ( ! modula_cloud_same_value( $stored, $state ) ) {
		$facts = modula_cloud_option_facts( $key, $state, $stored ) + array(
			'update_option_returned' => $updated,
			'last_query'             => $last_query,
			'last_db_error'          => $error,
		);
		throw new RuntimeException( 'Owned retained-resource context unconfirmed: ' . wp_json_encode( $facts ) );
	}
}
/**
 * Compare stored option data the way update_option() does. The lock keeps original site options,
 * and some are objects (e.g. modula_pro_license_data), which `===` compares by instance, not by value.
 */
function modula_cloud_same_value( $actual, $expected ): bool {
	return maybe_serialize( $actual ) === maybe_serialize( $expected );
}
/**
 * Locate a lock-state mismatch (refused write, stale options cache or another writer) by key names only.
 *
 * @return array<string,mixed>
 */
function modula_cloud_option_facts( string $key, array $expected, $stored ): array {
	global $wpdb;
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- The diagnostic must read the stored row past the options cache.
	$row        = $wpdb->get_row( $wpdb->prepare( "SELECT option_value, autoload FROM {$wpdb->options} WHERE option_name = %s", $key ), ARRAY_A );
	$db         = is_array( $row ) ? maybe_unserialize( $row['option_value'] ) : null;
	$cached     = wp_cache_get( $key, 'options' );
	$notoptions = wp_cache_get( 'notoptions', 'options' );
	// An unreadable information_schema is reported as unknown, not logged as a new site diagnostic.
	$suppressed = $wpdb->suppress_errors( true );
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery -- Asks InnoDB whether this connection still has an open transaction.
	$transactions = $wpdb->get_var( 'SELECT COUNT(*) FROM information_schema.innodb_trx WHERE trx_mysql_thread_id = CONNECTION_ID()' );
	$wpdb->suppress_errors( $suppressed );
	return array(
		'db_matches_expected' => modula_cloud_same_value( $db, $expected ),
		'db_differs'          => modula_cloud_differing_keys( $expected, $db ),
		'db_autoload'         => is_array( $row ) ? $row['autoload'] : null,
		'option_cache'        => false === $cached ? 'absent' : ( modula_cloud_same_value( maybe_unserialize( $cached ), $db ) ? 'matches_db' : 'differs_from_db' ),
		'in_alloptions'       => array_key_exists( $key, wp_load_alloptions() ),
		'in_notoptions'       => is_array( $notoptions ) && isset( $notoptions[ $key ] ),
		'get_option_differs'  => modula_cloud_differing_keys( $expected, $stored ),
		// Null when information_schema is not readable for this DB user.
		'open_transaction'    => null === $transactions ? null : '0' !== (string) $transactions,
	);
}
/**
 * Top-level keys whose values differ, with element counts for lists, or the type of a non-array value.
 *
 * @return array<string,array{expected:int|string,actual:int|string}>|string
 */
function modula_cloud_differing_keys( array $expected, $actual ) {
	if ( ! is_array( $actual ) ) {
		return gettype( $actual );
	}
	$shape     = static function ( $value ) {
		return is_array( $value ) ? count( $value ) : gettype( $value );
	};
	$differing = array();
	foreach ( array_unique( array_merge( array_keys( $expected ), array_keys( $actual ) ) ) as $name ) {
		if ( ! modula_cloud_same_value( $actual[ $name ] ?? null, $expected[ $name ] ?? null ) ) {
			$differing[ (string) $name ] = array(
				'expected' => $shape( $expected[ $name ] ?? null ),
				'actual'   => $shape( $actual[ $name ] ?? null ),
			);
		}
	}
	return $differing;
}
try {
	if ( ! empty( $state['controlled_storage'] ) ) {
		$modula_paid_methods = array(
			\Modula\V2\Abilities\Storage::class   => array( 'listing', 'browse', 'ingest', 'uningest', 'delete', 'execute' ),
			\Modula\V2\Abilities\Transfers::class => array( 'start', 'library', 'enqueue', 'cancel', 'read' ),
		);
		if ( 'pro' === getenv( 'MODULA_E2E_MODE' ) ) {
			modula_cloud_assert( \Modula\V2\Abilities\Pro_Dependency::methods( '\\Modula_Pro\\Abilities\\Storage_Executor', array( 'operations' => 0 ) ) && \Modula\V2\Abilities\Pro_Dependency::methods( '\\Modula_Pro\\Abilities\\Transfer_Executor', array( 'operations' => 0 ) ), 'Pro must expose its physically owned operation table.' );
		}
		foreach ( $modula_paid_methods as $modula_class => $modula_methods ) {
			foreach ( $modula_methods as $modula_method ) {
				modula_cloud_assert( ! method_exists( $modula_class, $modula_method ), 'Premium executor remains in Lite: ' . $modula_class . '::' . $modula_method );
			}
		}
	}
	$actor = (int) get_user_by( 'login', $run )->ID;
	wp_set_current_user( $actor );
	$prefix              = $run . '-' . getenv( 'MODULA_E2E_MODE' ) . '-' . $action;
	$modula_cloud_output = array( 'passed' => true, 'adapter_loaded' => class_exists( '\WP\MCP\Plugin' ) );
	$listing             = modula_cloud_call( 'list-storage-connections', array( 'page' => 1 ) );
	if ( 'lite' === getenv( 'MODULA_E2E_MODE' ) ) {
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- The shared runner supplies owned local JSON, not a URL.
		$modula_catalog        = json_decode( file_get_contents( getenv( 'MODULA_E2E_RUN_DIR' ) . '/catalog.json' ), true );
		$modula_blocked_inputs = array(
			'start-library-offload' => array(
				'scope'         => 'entire_library',
				'connection_id' => 'none',
				'revision'      => str_repeat( 'a', 64 ),
			),
			'delete-storage-object' => array(
				'id'               => $modula_catalog['attachments'][0]['id'],
				'connection_id'    => 'none',
				'key'              => 'none.jpg',
				'revision'         => str_repeat( 'a', 64 ),
				'storage_revision' => str_repeat( 'a', 64 ),
			),
		);
		foreach ( $modula_blocked_inputs as $modula_name => $modula_input ) {
			$modula_blocked_result = modula_cloud_call( $modula_name, $modula_input + array( 'request_id' => $prefix . '-' . $modula_name ) );
			modula_cloud_assert( 'rejected' === $modula_blocked_result['status'] && 'feature_unavailable' === $modula_blocked_result['code'] && ! empty( $modula_blocked_result['blockers'] ), 'Lite storage mutation must explain unavailability: ' . wp_json_encode( $modula_blocked_result ) );
		}
		modula_e2e_output( $modula_cloud_output ); return;
	}
	modula_cloud_assert( ! is_wp_error( $listing ) && ! empty( $listing['connections'] ), 'A real configured provider is required.' );
	$connection_id          = $listing['connections'][0]['id'];
	$connection = Connections_Controller::service()->find( $connection_id );
	$target = \WPChill\Folders\Storage\S3_Compatible_Request::resolve_target( $connection['endpoint'] ?? '', $connection['bucket'], $connection['region'] );
	$modula_cloud_host      = wp_parse_url( $target['url'], PHP_URL_HOST );
	$modula_cloud_addresses = ! empty( $state['controlled_storage'] ) ? array( '127.0.0.1' ) : gethostbynamel( $modula_cloud_host );
	modula_cloud_assert( ! empty( $modula_cloud_addresses ), 'Provider DNS resolves.' );
	$state['storage_dns'][ $modula_cloud_host ] = $modula_cloud_addresses[0];
	$store = new S3_Compatible_Object_Store(); $maps = new Option_Provider_Map_Repository();
	$uploads = wp_upload_dir();
	$make = static function ( $suffix ) use ( &$state, $key, $run, $prefix, $uploads, $marker, $connection_id ) {
		$relative = $run . '/' . $prefix . '-' . $suffix . '.jpg';
		$file = $uploads['basedir'] . '/' . $relative;
		$canvas = imagecreatetruecolor( 20, 20 ); imagefill( $canvas, 0, 0, imagecolorallocate( $canvas, 50, 100, 160 ) ); imagejpeg( $canvas, $file ); imagedestroy( $canvas );
		$id = wp_insert_attachment( array( 'post_mime_type' => 'image/jpeg', 'post_status' => 'inherit', 'post_title' => $prefix . '-' . $suffix, 'meta_input' => array( $marker => $run ) ), $file );
		wp_update_attachment_metadata( $id, array( 'width' => 20, 'height' => 20, 'file' => $relative, 'sizes' => array() ) );
		$state['storage_objects'][] = array( 'connection_id' => $connection_id, 'key' => $relative );
		update_option( $key, $state, false );
		return array( 'id' => $id, 'key' => $relative, 'file' => $file, 'sha256' => hash_file( 'sha256', $file ) );
	};
	$one = $make( 'one' ); $two = $make( 'two' );
	$folder = Folders_Controller::service()->create( array( 'name' => $prefix . '-library' ) );
	Folders_Controller::membership_service()->assign( array( 'folder_id' => $folder['id'], 'object_id' => $one['id'], 'object_type' => 'attachment' ) );
	$state['cloud_library_ids'] = array( $one['id'], $two['id'] ); update_option( $key, $state, false );
	$start = array( 'request_id' => $prefix . '-library', 'scope' => 'entire_library', 'connection_id' => $connection_id, 'revision' => Revision::organization() );
	$bad_scope = $start; unset( $bad_scope['scope'] );
	modula_cloud_assert( 'rejected' === modula_cloud_call( 'start-library-offload', $bad_scope )['status'], 'Explicit library scope required.' );
	$bad_connection = $start; $bad_connection['request_id'] .= '-bad-connection'; $bad_connection['connection_id'] = 'missing';
	modula_cloud_assert( 'rejected' === modula_cloud_call( 'start-library-offload', $bad_connection )['status'], 'Unknown connection refused.' );
	$queued = modula_cloud_call( 'start-library-offload', $start );
	modula_cloud_assert( 'in_progress' === $queued['status'] && 2 === $queued['transfer']['total'] && 'library' === $queued['transfer']['type'], 'Library admission: ' . wp_json_encode( $queued ) );
	modula_cloud_assert( $queued === modula_cloud_call( 'start-library-offload', $start ), 'Active replay reuses job.' );
	$service = Folder_Transfers_Controller::service();
	$busy = $service->enqueue_folder_offload( $folder['id'], $connection_id );
	modula_cloud_assert( is_wp_error( $busy ) && 'wpchill_folders_transfer_busy' === $busy->get_error_code(), 'Folder UI and library ability share queue.' );
	$part = $service->process_next_batch( 1 );
	modula_cloud_assert( 1 === $part['processed'] && $one['sha256'] === hash( 'sha256', $store->get( $connection, $one['key'] ) ), 'Real first library copy.' );
	$cancel = modula_cloud_call( 'cancel-folder-transfer', array( 'request_id' => $prefix . '-cancel', 'job_id' => $queued['transfer']['id'] ) );
	modula_cloud_assert( 1 === $cancel['transfer']['processed'] && 1 === $cancel['transfer']['remaining'], 'Cancellation preserves partial bytes.' );
	modula_cloud_assert( 'partial' === modula_cloud_call( 'recover-request', array( 'request_id' => $start['request_id'] ) )['status'], 'Partial library recovery.' );
	$start['request_id'] .= '-remaining'; $start['revision'] = Revision::organization();
	$next = modula_cloud_call( 'start-library-offload', $start ); $service->process_next_batch();
	$done = modula_cloud_call( 'recover-request', array( 'request_id' => $start['request_id'] ) );
	modula_cloud_assert( 'succeeded' === $done['status'] && 1 === $done['transfer']['processed'] && 1 === $done['transfer']['skipped'], 'Terminal library recovery with skips.' );
	modula_cloud_assert( $done === modula_cloud_call( 'start-library-offload', $start ), 'Terminal replay reuses job.' );
	modula_cloud_assert( $done['transfer']['expires_at'] >= time() + 29 * DAY_IN_SECONDS, 'Terminal result retained thirty days.' );
	modula_cloud_assert( empty( Folders_Controller::service()->find( $folder['id'] )['connection_id'] ), 'Library copy preserves folder residence.' );
	foreach ( array( $one, $two ) as $item ) { modula_cloud_assert( $maps->find_by_attachment( $item['id'] ) && $item['sha256'] === hash( 'sha256', $store->get( $connection, $item['key'] ) ) && ! is_file( $item['file'] ), 'Library bytes and mapping confirmed separately.' ); }
	$modula_cloud_output['transfer'] = $done['transfer']; $modula_cloud_output['library_request'] = $start['request_id'];
	// A source edit after admission fails without a provider PUT.
	$changed = $make( 'changed' ); $state['cloud_library_ids'] = array( $changed['id'] ); update_option( $key, $state, false );
	$start['request_id'] .= '-changed'; $start['revision'] = Revision::organization();
	$changed_job = modula_cloud_call( 'start-library-offload', $start ); file_put_contents( $changed['file'], 'changed after admission' );
	$failed = $service->process_next_batch();
	modula_cloud_assert( 1 === $failed['failed'] && 'source_changed' === $failed['results'][0]['code'] && 'partial' === modula_cloud_call( 'recover-request', array( 'request_id' => $start['request_id'] ) )['status'], 'Changed source yields per-item failure, never global success.' );
	// Current actor permissions also protect retained results.
	$deny = static function ( $caps, $cap, $user, $args ) use ( $one ) { return 'read_post' === $cap && (int) ( $args[0] ?? 0 ) === $one['id'] ? array( 'do_not_allow' ) : $caps; };
	add_filter( 'map_meta_cap', $deny, 10, 4 );
	modula_cloud_assert( 'forbidden' === modula_cloud_call( 'recover-request', array( 'request_id' => $modula_cloud_output['library_request'] ) )['status'], 'Revoked access hides retained library result.' );
	remove_filter( 'map_meta_cap', $deny, 10 );
	// Guard both the existing service and the new ability before the first DELETE.
	$delete_input = static function ( $item, $suffix ) use ( $prefix, $connection_id ) { return array( 'request_id' => $prefix . '-delete-' . $suffix, 'id' => $item['id'], 'connection_id' => $connection_id, 'key' => $item['key'], 'revision' => Revision::document( $item['id'] ), 'storage_revision' => Revision::organization() ); };
	$gallery = modula_e2e_insert( array( 'post_type' => 'modula-gallery', 'post_status' => 'private', 'post_title' => $prefix . '-usage', 'meta_input' => array( '_modula_beta' => '1', 'modula-images' => array( array( 'id' => $one['id'] ) ) ) ) );
	$before_guard = $delete_input( $one, 'used' );
	modula_cloud_assert( 'attachment_in_use' === modula_cloud_call( 'delete-storage-object', $before_guard )['code'], 'Known private gallery usage blocks ability.' );
	modula_cloud_assert( is_wp_error( Cloud_Delete_Controller::service()->delete_from_bucket( $one['id'] ) ), 'Existing service uses host usage guard.' );
	modula_cloud_assert( get_post( $one['id'] ) && $maps->find_by_attachment( $one['id'] ) && true === $store->head( $connection, $one['key'] ), 'Usage refusal preserves all three resources.' );
	wp_delete_post( $gallery, true );
	$deny_delete = static function ( $caps, $cap, $user, $args ) use ( $one ) { return 'delete_post' === $cap && (int) ( $args[0] ?? 0 ) === $one['id'] ? array( 'do_not_allow' ) : $caps; };
	add_filter( 'map_meta_cap', $deny_delete, 10, 4 );
	modula_cloud_assert( 'forbidden' === modula_cloud_call( 'delete-storage-object', $delete_input( $one, 'denied' ) )['status'] && is_wp_error( Cloud_Delete_Controller::service()->delete_from_bucket( $one['id'] ) ), 'Ability and ordinary service refuse revoked permission.' );
	remove_filter( 'map_meta_cap', $deny_delete, 10 );
	$refuse = static function ( $value, $post ) use ( $one ) { return $post->ID === $one['id'] ? false : $value; };
	add_filter( 'pre_delete_attachment', $refuse, 999, 2 );
	$refused = modula_cloud_call( 'delete-storage-object', $delete_input( $one, 'wordpress-refused' ) );
	modula_cloud_assert( 'rejected' === $refused['status'] && true === $store->head( $connection, $one['key'] ) && get_post( $one['id'] ) && $maps->find_by_attachment( $one['id'] ), 'Actual WordPress refusal precedes remote deletion.' );
	remove_filter( 'pre_delete_attachment', $refuse, 999 );
	$mismatch = $delete_input( $one, 'mismatch' ); $mismatch['key'] .= '-wrong';
	modula_cloud_assert( 'storage_target_mismatch' === modula_cloud_call( 'delete-storage-object', $mismatch )['code'], 'Exact mapped remote target required.' );
	$stale = $delete_input( $one, 'stale' ); wp_update_post( array( 'ID' => $one['id'], 'post_title' => 'Changed title' ) );
	modula_cloud_assert( 'conflict' === modula_cloud_call( 'delete-storage-object', $stale )['status'], 'Ordinary attachment change invalidates delete revision.' );
	$remove = $delete_input( $one, 'success' ); $removed = modula_cloud_call( 'delete-storage-object', $remove );
	modula_cloud_assert( 'succeeded' === $removed['status'] && ! get_post( $one['id'] ) && ! $maps->find_by_attachment( $one['id'] ) && is_wp_error( $store->head( $connection, $one['key'] ) ), 'Cloud delete confirms all resource removals: ' . wp_json_encode( $removed ) );
	modula_cloud_assert( $removed === modula_cloud_call( 'delete-storage-object', $remove ) && $removed === modula_cloud_call( 'recover-request', array( 'request_id' => $remove['request_id'] ) ), 'Replay recovers a deleted target.' );
	$deny_edit_primitive = static function ( $allcaps ) { $allcaps['edit_posts'] = false; $allcaps['edit_others_posts'] = false; return $allcaps; };
	add_filter( 'user_has_cap', $deny_edit_primitive );
	modula_cloud_assert( 'forbidden' === modula_cloud_call( 'recover-request', array( 'request_id' => $remove['request_id'] ) )['status'], 'Deleted-target recovery rechecks original edit primitives, not only delete permissions.' );
	remove_filter( 'user_has_cap', $deny_edit_primitive );
	$modula_cloud_output['deleted']  = $removed;
	$modula_cloud_output['retained'] = array(
		'delete_input'     => $remove,
		'transfer_request' => $start['request_id'],
		'delete'           => $removed,
		'transfer'         => modula_cloud_call( 'recover-request', array( 'request_id' => $start['request_id'] ) ),
	);
	modula_cloud_retain_resource( $state, $key, $changed['id'] );
	// A bounded provider fault on a size after the original was really deleted.
	$size_key = dirname( $two['key'] ) . '/size-' . basename( $two['key'] );
	$state['storage_objects'][] = array( 'connection_id' => $connection_id, 'key' => $size_key ); update_option( $key, $state, false );
	modula_cloud_assert( true === $store->put( $connection, $size_key, 'owned size bytes', 'image/jpeg' ), 'Real owned derivative created.' );
	$meta = wp_get_attachment_metadata( $two['id'], true ); $meta['sizes']['thumbnail'] = array( 'file' => basename( $size_key ) ); wp_update_attachment_metadata( $two['id'], $meta );
	$fault = static function ( $pre, $args, $url ) use ( $size_key ) { return 'DELETE' === ( $args['method'] ?? '' ) && false !== strpos( rawurldecode( $url ), $size_key ) ? new WP_Error( 'controlled_failure', 'private provider detail' ) : $pre; };
	add_filter( 'pre_http_request', $fault, 10, 3 );
	$partial_input = $delete_input( $two, 'partial' ); $partial = modula_cloud_call( 'delete-storage-object', $partial_input );
	remove_filter( 'pre_http_request', $fault, 10 );
	modula_cloud_assert( 'uncertain' === $partial['status'] && 1 === $partial['storage']['remote_deleted'] && 2 === $partial['storage']['remote_total'] && 'uncertain' === $partial['storage']['remote_bytes'] && ! get_post( $two['id'] ) && ! $maps->find_by_attachment( $two['id'] ) && $two['id'] === $maps->find_attachment_id( $connection_id, $two['key'] ) && true === $store->head( $connection, $size_key ) && is_wp_error( $store->head( $connection, $two['key'] ) ), 'Partial remote deletion is uncertain; WordPress removal committed, orphan map index and derivative preserved.' );
	modula_cloud_assert( $partial === modula_cloud_call( 'delete-storage-object', $partial_input ) && true === $store->head( $connection, $size_key ), 'Uncertainty never retries remaining remote bytes.' );
	modula_cloud_assert( false === strpos( wp_json_encode( $partial ), 'private provider detail' ), 'Provider details do not leak.' );
	$modula_cloud_output['uncertain'] = $partial;
	// Separate intact resources for authenticated HTTP mutations and browser readback.
	$http = $make( 'http-one' ); $http2 = $make( 'http-two' );
	$state['cloud_library_ids'] = array( $http['id'], $http2['id'] ); update_option( $key, $state, false );
	$gallery_id = modula_e2e_insert( array( 'post_type' => 'modula-gallery', 'post_status' => 'publish', 'post_title' => $prefix . '-library-visitor', 'meta_input' => array( '_modula_beta' => '1' ) ) );
	\Modula\V2\Meta_Sync::apply_new_beta_gallery_create_defaults( $gallery_id );
	\Modula\V2\Meta_Sync::persist_merged_gallery_items( $gallery_id, array( array( 'id' => $http2['id'] ) ), false );
	$page_id = modula_e2e_insert( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $prefix . '-visitor', 'post_content' => '[modula id="' . $gallery_id . '"]' ) );
	$modula_cloud_output['gallery'] = array( 'id' => $gallery_id, 'editor_url' => admin_url( 'post.php?post=' . $gallery_id . '&action=edit' ), 'page_url' => get_permalink( $page_id ) );
	$crash = $make( 'interrupted' );
	$crash['size_key'] = dirname( $crash['key'] ) . '/size-' . basename( $crash['key'] );
	$state['storage_objects'][]     = array( 'connection_id' => $connection_id, 'key' => $crash['size_key'] ); update_option( $key, $state, false );
	foreach ( array( $crash['key'], $crash['size_key'] ) as $remote_key ) { modula_cloud_assert( true === $store->put( $connection, $remote_key, file_get_contents( $crash['file'] ), 'image/jpeg' ), 'Owned interruption fixture uploaded.' ); }
	$maps->save( $crash['id'], array( 'connection_id' => $connection_id, 'bucket' => $connection['bucket'], 'key' => $crash['key'], 'provider' => 's3' ) );
	$meta = wp_get_attachment_metadata( $crash['id'], true ); $meta['sizes']['thumbnail'] = array( 'file' => basename( $crash['size_key'] ) ); wp_update_attachment_metadata( $crash['id'], $meta );
	$modula_cloud_output['crash_item'] = $crash;
	$modula_cloud_output['transfer'] = $failed;
	$modula_cloud_output['http_items'] = array( $http, $http2 ); $modula_cloud_output['connection_id'] = $connection_id;
	$modula_cloud_output['folder_id'] = (int) $folder['id'];
	wp_set_current_user( 0 );
	modula_cloud_assert( is_wp_error( modula_cloud_call( 'read-folder-transfer', array( 'job_id' => $failed['id'] ) ) ), 'Anonymous job read denied.' );
	wp_set_current_user( $actor );
	modula_e2e_output( $modula_cloud_output );
} catch ( Throwable $error ) { WP_CLI::error( basename( $error->getFile() ) . ':' . $error->getLine() . ' ' . $error->getMessage() ); }
