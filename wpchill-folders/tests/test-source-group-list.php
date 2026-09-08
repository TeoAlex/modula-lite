<?php
/**
 * CLI tests: storage connections as source groups, prefix-scoped live list.
 *
 * php wpchill-folders/tests/test-source-group-list.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_list_assert( $ok, $msg ) {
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

$GLOBALS['wpchill_folders_test_actions']     = array();
$GLOBALS['wpchill_folders_insert_posts']   = 0;
$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_body'] = '';

if ( ! function_exists( 'add_action' ) ) {
	/**
	 * @param string   $hook     Hook.
	 * @param callable $callback Callback.
	 * @param int      $priority Priority.
	 * @param int      $accepted Accepted args.
	 * @return true
	 */
	function add_action( $hook, $callback, $priority = 10, $accepted = 1 ) {
		$GLOBALS['wpchill_folders_test_actions'][] = array(
			'hook'     => $hook,
			'callback' => $callback,
			'priority' => $priority,
		);
		unset( $accepted );
		return true;
	}
}

if ( ! function_exists( 'sanitize_key' ) ) {
	/**
	 * @param string $key Key.
	 * @return string
	 */
	function sanitize_key( $key ) {
		$key = strtolower( (string) $key );
		return (string) preg_replace( '/[^a-z0-9_\-]/', '', $key );
	}
}

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param string $str String.
	 * @return string
	 */
	function sanitize_text_field( $str ) {
		return trim( strip_tags( (string) $str ) );
	}
}

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return '11111111-1111-4111-8111-111111111111';
	}
}

if ( ! function_exists( '__' ) ) {
	/**
	 * @param string $text   Text.
	 * @param string $domain Domain.
	 * @return string
	 */
	function __( $text, $domain = 'default' ) {
		unset( $domain );
		return $text;
	}
}

if ( ! function_exists( 'wp_insert_post' ) ) {
	/**
	 * @param array $postarr Post.
	 * @return int
	 */
	function wp_insert_post( $postarr ) {
		++$GLOBALS['wpchill_folders_insert_posts'];
		unset( $postarr );
		return 1;
	}
}

if ( ! function_exists( 'wp_insert_attachment' ) ) {
	/**
	 * @param array $args Args.
	 * @return int
	 */
	function wp_insert_attachment( $args ) {
		++$GLOBALS['wpchill_folders_insert_posts'];
		unset( $args );
		return 1;
	}
}

if ( ! function_exists( 'wp_remote_request' ) ) {
	/**
	 * @param string $url  URL.
	 * @param array  $args Args.
	 * @return array
	 */
	function wp_remote_request( $url, $args = array() ) {
		$GLOBALS['wpchill_folders_test_http'][] = array(
			'url'  => $url,
			'args' => $args,
		);
		unset( $args );
		return array(
			'body'     => (string) $GLOBALS['wpchill_folders_test_http_body'],
			'response' => array(
				'code' => 200,
			),
		);
	}
}

if ( ! function_exists( 'wp_remote_retrieve_response_code' ) ) {
	/**
	 * @param array $response Response.
	 * @return int
	 */
	function wp_remote_retrieve_response_code( $response ) {
		return isset( $response['response']['code'] ) ? (int) $response['response']['code'] : 0;
	}
}

if ( ! function_exists( 'wp_remote_retrieve_body' ) ) {
	/**
	 * @param array $response Response.
	 * @return string
	 */
	function wp_remote_retrieve_body( $response ) {
		return isset( $response['body'] ) ? (string) $response['body'] : '';
	}
}

if ( ! function_exists( 'is_wp_error' ) ) {
	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	function is_wp_error( $value ) {
		return is_object( $value ) && is_a( $value, 'WP_Error' );
	}
}

require dirname( __DIR__ ) . '/wpchill-folders.php';

use WPChill\Folders\Rest\Connections_Controller;
use WPChill\Folders\Rest\Source_Groups_Controller;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\In_Memory_Source_Group_List_Adapter;

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

$booted = wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);
wpchill_folders_list_assert( true === $booted, 'init with storage entitlement succeeds' );

$repo = new In_Memory_Connection_Repository();
$svc  = new Connection_Service( $repo );
Connections_Controller::set_service( $svc );

$created = $svc->create(
	array(
		'endpoint'   => 'https://s3.example.com',
		'region'     => 'auto',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'photos',
	)
);
wpchill_folders_list_assert( is_array( $created ) && ! empty( $created['id'] ), 'connection create returns id' );

$groups = Source_Groups_Controller::get_source_groups_payload();
wpchill_folders_list_assert( isset( $groups['groups'] ) && is_array( $groups['groups'] ), 'source-groups payload wraps groups' );
wpchill_folders_list_assert(
	array(
		array(
			'id'    => $created['id'],
			'label' => 'photos',
		),
	) === $groups['groups'],
	'saved connection appears as a source group labelled with the bucket'
);

$boot = \WPChill\Folders\Admin\Media_Library::boot_data();
wpchill_folders_list_assert(
	isset( $boot['sourceGroups'] ) && array(
		array(
			'id'    => $created['id'],
			'label' => 'photos',
		),
	) === $boot['sourceGroups'],
	'boot data lists the connection as a source group'
);

$dummy = new In_Memory_Source_Group_List_Adapter(
	array(
		'' => array(
			array(
				'key'      => 'photos/',
				'name'     => 'photos',
				'kind'     => 'prefix',
				'ingested' => false,
			),
			array(
				'key'      => 'readme.txt',
				'name'     => 'readme.txt',
				'kind'     => 'object',
				'ingested' => false,
			),
		),
		'photos/' => array(
			array(
				'key'      => 'photos/cat.jpg',
				'name'     => 'cat.jpg',
				'kind'     => 'object',
				'ingested' => false,
			),
		),
	)
);
wpchill_folders_list_assert(
	true === wpchill_folders_register_source_group( 'dummy', 'Dummy Drive', $dummy ),
	'test host can register a dummy source group for prefix listing'
);

$GLOBALS['wpchill_folders_insert_posts'] = 0;

class WPChill_Folders_List_Test_Request {
	/**
	 * @var array
	 */
	private $params;

	/**
	 * @param array $params Params.
	 */
	public function __construct( array $params = array() ) {
		$this->params = $params;
	}

	/**
	 * @param string $key Key.
	 * @return mixed
	 */
	public function get_param( $key ) {
		return array_key_exists( $key, $this->params ) ? $this->params[ $key ] : null;
	}
}

$root_children = Source_Groups_Controller::get_children_payload(
	new WPChill_Folders_List_Test_Request(
		array(
			'id'         => 'dummy',
			'parent_key' => '',
		)
	)
);
wpchill_folders_list_assert( isset( $root_children['children'] ) && is_array( $root_children['children'] ), 'children payload wraps children' );
wpchill_folders_list_assert(
	array(
		array(
			'key'      => 'photos/',
			'name'     => 'photos',
			'kind'     => 'prefix',
			'ingested' => false,
		),
		array(
			'key'      => 'readme.txt',
			'name'     => 'readme.txt',
			'kind'     => 'object',
			'ingested' => false,
		),
	) === $root_children['children'],
	'group root lists only the requested prefix (delimiter children, not nested keys)'
);

$nested = Source_Groups_Controller::get_children_payload(
	new WPChill_Folders_List_Test_Request(
		array(
			'id'         => 'dummy',
			'parent_key' => 'photos/',
		)
	)
);
wpchill_folders_list_assert(
	isset( $nested['children'] ) && array(
		array(
			'key'      => 'photos/cat.jpg',
			'name'     => 'cat.jpg',
			'kind'     => 'object',
			'ingested' => false,
		),
	) === $nested['children'],
	'prefix drill-down lists only that prefix’s children'
);

wpchill_folders_list_assert(
	0 === $GLOBALS['wpchill_folders_insert_posts'],
	'browsing source-group children does not create attachment posts'
);

$connection = array(
	'endpoint'   => 'https://s3.example.com',
	'region'     => 'auto',
	'access_key' => 'AKIA',
	'secret_key' => 'secret',
	'bucket'     => 'photos',
);

$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_body'] = '<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <Name>photos</Name>
  <Prefix></Prefix>
  <Delimiter>/</Delimiter>
  <IsTruncated>false</IsTruncated>
  <Contents>
    <Key>readme.txt</Key>
    <Size>12</Size>
  </Contents>
  <Contents>
    <Key>photos/</Key>
    <Size>0</Size>
  </Contents>
  <CommonPrefixes>
    <Prefix>photos/</Prefix>
  </CommonPrefixes>
</ListBucketResult>';

$s3          = new \WPChill\Folders\Storage\S3_Compatible_Source_Group_List_Adapter( $connection );
$root_listed = $s3->list_children( '' );
wpchill_folders_list_assert(
	array(
		array(
			'key'      => 'photos/',
			'name'     => 'photos',
			'kind'     => 'prefix',
			'ingested' => false,
		),
		array(
			'key'      => 'readme.txt',
			'name'     => 'readme.txt',
			'kind'     => 'object',
			'ingested' => false,
		),
	) === $root_listed,
	'S3 delimiter listing maps prefixes as folders and keys as objects'
);

$root_url = isset( $GLOBALS['wpchill_folders_test_http'][0]['url'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['url']
	: '';
wpchill_folders_list_assert(
	false !== strpos( $root_url, 'delimiter=%2F' ) || false !== strpos( $root_url, 'delimiter=/' ),
	'root ListObjects request uses delimiter so the bucket is not dumped as a flat key list'
);

$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_body'] = '<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <Name>photos</Name>
  <Prefix>photos/</Prefix>
  <Delimiter>/</Delimiter>
  <IsTruncated>false</IsTruncated>
  <Contents>
    <Key>photos/cat.jpg</Key>
    <Size>80</Size>
  </Contents>
  <Contents>
    <Key>photos/</Key>
    <Size>0</Size>
  </Contents>
  <CommonPrefixes>
    <Prefix>photos/vacation/</Prefix>
  </CommonPrefixes>
</ListBucketResult>';

$nested_listed = $s3->list_children( 'photos/' );
wpchill_folders_list_assert(
	array(
		array(
			'key'      => 'photos/vacation/',
			'name'     => 'vacation',
			'kind'     => 'prefix',
			'ingested' => false,
		),
		array(
			'key'      => 'photos/cat.jpg',
			'name'     => 'cat.jpg',
			'kind'     => 'object',
			'ingested' => false,
		),
	) === $nested_listed,
	'prefix-scoped ListObjects does not include sibling prefixes or the prefix placeholder key'
);

$nested_url = isset( $GLOBALS['wpchill_folders_test_http'][0]['url'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['url']
	: '';
wpchill_folders_list_assert(
	false !== strpos( $nested_url, 'prefix=photos%2F' ) || false !== strpos( $nested_url, 'prefix=photos/' ),
	'ListObjects request is scoped to the requested remote prefix'
);

$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_body'] = '<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <Name>photos</Name>
  <Prefix></Prefix>
  <Delimiter>/</Delimiter>
  <IsTruncated>false</IsTruncated>
  <CommonPrefixes>
    <Prefix>photos/</Prefix>
  </CommonPrefixes>
</ListBucketResult>';
$GLOBALS['wpchill_folders_insert_posts'] = 0;

$connection_children = Source_Groups_Controller::get_children_payload(
	new WPChill_Folders_List_Test_Request(
		array(
			'id'         => $created['id'],
			'parent_key' => '',
		)
	)
);
wpchill_folders_list_assert(
	isset( $connection_children['children'] ) && array(
		array(
			'key'      => 'photos/',
			'name'     => 'photos',
			'kind'     => 'prefix',
			'ingested' => false,
		),
	) === $connection_children['children'],
	'connection source group lists live children without ingest'
);
wpchill_folders_list_assert(
	0 === $GLOBALS['wpchill_folders_insert_posts'],
	'listing a connection source group does not create attachment posts'
);

$query_filter = new \WPChill\Folders\Admin\Attachment_Query_Filter(
	new \WPChill\Folders\Memberships\In_Memory_Membership_Repository(),
	new \WPChill\Folders\Folders\In_Memory_Folder_Repository()
);
$storage_query = $query_filter->apply( array(), $created['id'] );
wpchill_folders_list_assert(
	isset( $storage_query['post__in'] ) && array( 0 ) === $storage_query['post__in'],
	'browsing a source group does not list media-folder attachments'
);
$prefix_query = $query_filter->apply( array(), $created['id'] . '::photos/' );
wpchill_folders_list_assert(
	isset( $prefix_query['post__in'] ) && array( 0 ) === $prefix_query['post__in'],
	'browsing a remote prefix does not list media-folder attachments'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
