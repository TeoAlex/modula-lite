<?php
/**
 * CLI tests: ListBuckets / CreateBucket after credentials (ticket 08).
 *
 * php wpchill-folders/tests/test-bucket-catalog.php
 *
 * @package WPChill_Folders
 */

$failures = 0;

/**
 * @param bool   $ok  Assertion.
 * @param string $msg Label.
 * @return void
 */
function wpchill_folders_bucket_assert( $ok, $msg ) {
	global $failures;
	if ( $ok ) {
		echo "ok - {$msg}\n";
		return;
	}
	++$failures;
	echo "FAIL - {$msg}\n";
}

/**
 * @param mixed $value Value.
 * @return bool
 */
function wpchill_folders_bucket_is_error( $value ) {
	if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
		return true;
	}
	return is_array( $value ) && isset( $value['code'], $value['message'] );
}

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', true );
}

$GLOBALS['wpchill_folders_test_actions']      = array();
$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_body']    = '';
$GLOBALS['wpchill_folders_test_http_code']    = 200;
$GLOBALS['wpchill_folders_test_http_message'] = 'OK';
$GLOBALS['wpchill_folders_test_http_handler'] = null;
$GLOBALS['wpchill_folders_test_menus']        = array();
$GLOBALS['wpchill_folders_test_options']      = array();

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

if ( ! function_exists( 'sanitize_text_field' ) ) {
	/**
	 * @param string $str String.
	 * @return string
	 */
	function sanitize_text_field( $str ) {
		return trim( strip_tags( (string) $str ) );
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

if ( ! function_exists( 'wp_generate_uuid4' ) ) {
	/**
	 * @return string
	 */
	function wp_generate_uuid4() {
		return '22222222-2222-4222-8222-222222222222';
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

if ( ! function_exists( 'wp_parse_url' ) ) {
	/**
	 * @param string $url URL.
	 * @return array|false
	 */
	function wp_parse_url( $url ) {
		return parse_url( $url );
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
		if ( is_callable( $GLOBALS['wpchill_folders_test_http_handler'] ) ) {
			return call_user_func( $GLOBALS['wpchill_folders_test_http_handler'], $url, $args );
		}
		return array(
			'body'     => (string) $GLOBALS['wpchill_folders_test_http_body'],
			'response' => array(
				'code'    => (int) $GLOBALS['wpchill_folders_test_http_code'],
				'message' => (string) $GLOBALS['wpchill_folders_test_http_message'],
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

if ( ! function_exists( 'wp_remote_retrieve_response_message' ) ) {
	/**
	 * @param array $response Response.
	 * @return string
	 */
	function wp_remote_retrieve_response_message( $response ) {
		return isset( $response['response']['message'] ) ? (string) $response['response']['message'] : '';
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
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\In_Memory_Bucket_Catalog;
use WPChill\Folders\Storage\In_Memory_Connection_Repository;
use WPChill\Folders\Storage\S3_Compatible_Bucket_Catalog;
use WPChill\Folders\Storage\S3_Compatible_Connection_Tester;
use WPChill\Folders\Storage\S3_Compatible_Request;

// --- Seam: S3_Compatible_Request account-level target (ListBuckets, empty endpoint = AWS) ---

$aws_east = S3_Compatible_Request::resolve_account_target( '', 'us-east-1' );
wpchill_folders_bucket_assert(
	's3.amazonaws.com' === $aws_east['host']
		&& '/' === $aws_east['path']
		&& 'https://s3.amazonaws.com/' === $aws_east['url'],
	'empty endpoint + us-east-1 lists at s3.amazonaws.com'
);

$aws_eu = S3_Compatible_Request::resolve_account_target( '', 'eu-west-1' );
wpchill_folders_bucket_assert(
	's3.eu-west-1.amazonaws.com' === $aws_eu['host']
		&& 'https://s3.eu-west-1.amazonaws.com/' === $aws_eu['url'],
	'empty endpoint + region lists at s3.{region}.amazonaws.com'
);

$custom = S3_Compatible_Request::resolve_account_target( 'https://s3.example.com', 'auto' );
wpchill_folders_bucket_assert(
	's3.example.com' === $custom['host']
		&& '/' === $custom['path']
		&& 'https://s3.example.com/' === $custom['url'],
	'custom endpoint ListBuckets uses the endpoint host without a bucket path'
);

$bare = S3_Compatible_Request::resolve_account_target( 'account.r2.cloudflarestorage.com', 'auto' );
wpchill_folders_bucket_assert(
	'account.r2.cloudflarestorage.com' === $bare['host']
		&& 'https://account.r2.cloudflarestorage.com/' === $bare['url'],
	'scheme-less custom endpoint still resolves for ListBuckets'
);

// --- Seam: S3_Compatible_Bucket_Catalog ListBuckets + CreateBucket ---

$credentials = array(
	'endpoint'   => '',
	'region'     => 'us-east-1',
	'access_key' => 'AKIA',
	'secret_key' => 'secret',
);

$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_code'] = 200;
$GLOBALS['wpchill_folders_test_http_body'] = '<?xml version="1.0" encoding="UTF-8"?>
<ListAllMyBucketsResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <Buckets>
    <Bucket><Name>archives</Name></Bucket>
    <Bucket><Name>photos</Name></Bucket>
  </Buckets>
</ListAllMyBucketsResult>';

$catalog = new S3_Compatible_Bucket_Catalog();
$listed  = $catalog->list_buckets( $credentials );
wpchill_folders_bucket_assert(
	array( 'archives', 'photos' ) === $listed,
	'ListBuckets returns bucket names from ListAllMyBucketsResult'
);

$list_url = isset( $GLOBALS['wpchill_folders_test_http'][0]['url'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['url']
	: '';
wpchill_folders_bucket_assert(
	'https://s3.amazonaws.com/' === $list_url || 0 === strpos( $list_url, 'https://s3.amazonaws.com/' ),
	'ListBuckets with empty endpoint hits the AWS account endpoint, not a bucket host'
);
$list_method = isset( $GLOBALS['wpchill_folders_test_http'][0]['args']['method'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['args']['method']
	: '';
wpchill_folders_bucket_assert( 'GET' === $list_method, 'ListBuckets is GET' );

$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_code']    = 200;
$GLOBALS['wpchill_folders_test_http_message'] = 'OK';
$GLOBALS['wpchill_folders_test_http_body']    = '<not-xml';
$list_garbage                                 = $catalog->list_buckets( $credentials );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $list_garbage ),
	'unreadable ListBuckets body is an error so the UI can fall back to text'
);

$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_code']    = 403;
$GLOBALS['wpchill_folders_test_http_message'] = 'Forbidden';
$GLOBALS['wpchill_folders_test_http_body']    = '<?xml version="1.0" encoding="UTF-8"?>
<Error>
  <Code>AccessDenied</Code>
  <Message>Access Denied</Message>
</Error>';

$list_denied = $catalog->list_buckets( $credentials );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $list_denied ),
	'ListBuckets IAM/provider failure is an error (UI falls back to text)'
);
$list_denied_message = is_object( $list_denied ) && method_exists( $list_denied, 'get_error_message' )
	? $list_denied->get_error_message()
	: ( is_array( $list_denied ) ? (string) $list_denied['message'] : '' );
wpchill_folders_bucket_assert(
	false !== strpos( $list_denied_message, 'Access Denied' ),
	'ListBuckets error keeps the provider message'
);

$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_code']    = 200;
$GLOBALS['wpchill_folders_test_http_message'] = 'OK';
$GLOBALS['wpchill_folders_test_http_body']    = '';

$created_name = $catalog->create_bucket( $credentials, 'new-photos' );
wpchill_folders_bucket_assert( 'new-photos' === $created_name, 'CreateBucket returns the created name' );

$create_req = isset( $GLOBALS['wpchill_folders_test_http'][0] ) ? $GLOBALS['wpchill_folders_test_http'][0] : array();
$create_url = isset( $create_req['url'] ) ? (string) $create_req['url'] : '';
wpchill_folders_bucket_assert(
	false !== strpos( $create_url, 'new-photos.s3.amazonaws.com' ),
	'CreateBucket with empty endpoint uses the AWS bucket host'
);
wpchill_folders_bucket_assert(
	isset( $create_req['args']['method'] ) && 'PUT' === $create_req['args']['method'],
	'CreateBucket is PUT'
);
wpchill_folders_bucket_assert(
	! isset( $create_req['args']['body'] ) || '' === (string) $create_req['args']['body'],
	'CreateBucket in us-east-1 has no LocationConstraint body'
);

$public_block  = null;
$public_policy = null;
foreach ( $GLOBALS['wpchill_folders_test_http'] as $http_row ) {
	$url = isset( $http_row['url'] ) ? (string) $http_row['url'] : '';
	if ( false !== strpos( $url, 'publicAccessBlock' ) ) {
		$public_block = $http_row;
	}
	if ( false !== strpos( $url, 'policy' ) ) {
		$public_policy = $http_row;
	}
}
wpchill_folders_bucket_assert(
	null !== $public_block && isset( $public_block['args']['method'] ) && 'PUT' === $public_block['args']['method'],
	'CreateBucket turns off Block Public Access so GetObject can be public'
);
wpchill_folders_bucket_assert(
	null !== $public_policy
		&& isset( $public_policy['args']['body'] )
		&& false !== strpos( (string) $public_policy['args']['body'], 's3:GetObject' )
		&& false !== strpos( (string) $public_policy['args']['body'], 'new-photos' ),
	'CreateBucket puts a public GetObject bucket policy'
);

$eu_credentials                            = array(
	'endpoint'   => '',
	'region'     => 'eu-west-1',
	'access_key' => 'AKIA',
	'secret_key' => 'secret',
);
$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_code'] = 200;
$GLOBALS['wpchill_folders_test_http_body'] = '';
$catalog->create_bucket( $eu_credentials, 'eu-photos' );
$eu_body = isset( $GLOBALS['wpchill_folders_test_http'][0]['args']['body'] )
	? (string) $GLOBALS['wpchill_folders_test_http'][0]['args']['body']
	: '';
wpchill_folders_bucket_assert(
	false !== strpos( $eu_body, 'eu-west-1' ) && false !== strpos( $eu_body, 'LocationConstraint' ),
	'CreateBucket outside us-east-1 sends LocationConstraint from the form region'
);

$custom_credentials                        = array(
	'endpoint'   => 'https://s3.example.com',
	'region'     => 'auto',
	'access_key' => 'AKIA',
	'secret_key' => 'secret',
);
$GLOBALS['wpchill_folders_test_http']      = array();
$GLOBALS['wpchill_folders_test_http_code'] = 200;
$GLOBALS['wpchill_folders_test_http_body'] = '';
$catalog->create_bucket( $custom_credentials, 'r2-photos' );
$custom_create = isset( $GLOBALS['wpchill_folders_test_http'][0] ) ? $GLOBALS['wpchill_folders_test_http'][0] : array();
$custom_url    = isset( $custom_create['url'] ) ? (string) $custom_create['url'] : '';
wpchill_folders_bucket_assert(
	false !== strpos( $custom_url, 's3.example.com' ) && false !== strpos( $custom_url, 'r2-photos' ),
	'CreateBucket on a custom endpoint is path-style on that host'
);
$custom_body = isset( $custom_create['args']['body'] ) ? (string) $custom_create['args']['body'] : '';
wpchill_folders_bucket_assert(
	'' === $custom_body,
	'CreateBucket on a custom endpoint does not send AWS LocationConstraint'
);

$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_code']    = 409;
$GLOBALS['wpchill_folders_test_http_message'] = 'Conflict';
$GLOBALS['wpchill_folders_test_http_body']    = '<?xml version="1.0" encoding="UTF-8"?>
<Error>
  <Code>BucketAlreadyExists</Code>
  <Message>The requested bucket name is not available.</Message>
</Error>';
$create_denied                                = $catalog->create_bucket( $credentials, 'taken' );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $create_denied ),
	'CreateBucket name-taken is an error'
);
$create_denied_message = is_object( $create_denied ) && method_exists( $create_denied, 'get_error_message' )
	? $create_denied->get_error_message()
	: ( is_array( $create_denied ) ? (string) $create_denied['message'] : '' );
wpchill_folders_bucket_assert(
	false !== strpos( $create_denied_message, 'not available' ),
	'CreateBucket error keeps the provider message'
);

$empty_name = $catalog->create_bucket( $credentials, '  ' );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $empty_name ),
	'CreateBucket rejects an empty name'
);

// --- Seam: REST wpchill-folders/v1 list + create bucket from unsaved credentials ---

$ref  = new ReflectionClass( \WPChill\Folders\Plugin::class );
$prop = $ref->getProperty( 'instance' );
$prop->setAccessible( true );
$prop->setValue( null, null );

$GLOBALS['wpchill_folders_test_actions'] = array();
wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => true,
	)
);

class WPChill_Folders_Bucket_Test_Request {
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

	/**
	 * @return array
	 */
	public function get_json_params() {
		return $this->params;
	}
}

$memory_catalog          = new In_Memory_Bucket_Catalog();
$memory_catalog->buckets = array( 'archives', 'photos' );
Connections_Controller::set_catalog( $memory_catalog );
Connections_Controller::set_service( new Connection_Service( new In_Memory_Connection_Repository() ) );

$list_req  = new WPChill_Folders_Bucket_Test_Request(
	array(
		'endpoint'   => '',
		'region'     => 'us-east-1',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
	)
);
$list_rest = Connections_Controller::list_buckets( $list_req );
wpchill_folders_bucket_assert(
	is_array( $list_rest ) && isset( $list_rest['buckets'] ) && array( 'archives', 'photos' ) === $list_rest['buckets'],
	'connections REST list-buckets returns names from unsaved credentials'
);

$create_req_rest = new WPChill_Folders_Bucket_Test_Request(
	array(
		'endpoint'   => '',
		'region'     => 'us-east-1',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'brand-new',
	)
);
$create_rest     = Connections_Controller::create_bucket( $create_req_rest );
wpchill_folders_bucket_assert(
	is_array( $create_rest ) && 'brand-new' === $create_rest['bucket'],
	'connections REST create-bucket returns the created name'
);
wpchill_folders_bucket_assert(
	in_array( 'brand-new', $memory_catalog->buckets, true ),
	'connections REST create-bucket records the new bucket on the catalog'
);

$memory_catalog->list_error = array(
	'code'    => 'wpchill_folders_list_buckets_failed',
	'message' => 'Access Denied',
);
$list_fail                  = Connections_Controller::list_buckets( $list_req );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $list_fail ),
	'connections REST list-buckets surfaces catalog errors'
);

$memory_catalog->list_error   = null;
$memory_catalog->create_error = array(
	'code'    => 'wpchill_folders_create_bucket_failed',
	'message' => 'The requested bucket name is not available.',
);
$create_fail                  = Connections_Controller::create_bucket( $create_req_rest );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $create_fail ),
	'connections REST create-bucket surfaces catalog errors'
);
wpchill_folders_bucket_assert(
	'AKIA' === $list_req->get_param( 'access_key' ),
	'create-bucket error does not wipe request credentials'
);

$saved_repo = new In_Memory_Connection_Repository();
$saved_svc  = new Connection_Service( $saved_repo );
$saved      = $saved_svc->create(
	array(
		'endpoint'   => '',
		'region'     => 'us-east-1',
		'access_key' => 'AKIA',
		'secret_key' => 'stored-secret',
		'bucket'     => 'photos',
	)
);
Connections_Controller::set_service( $saved_svc );
$memory_catalog->create_error    = null;
$memory_catalog->last_connection = null;
$edit_list                       = Connections_Controller::list_buckets(
	new WPChill_Folders_Bucket_Test_Request(
		array(
			'id'         => $saved['id'],
			'region'     => 'us-east-1',
			'access_key' => 'AKIA',
		)
	)
);
wpchill_folders_bucket_assert(
	is_array( $edit_list ) && isset( $edit_list['buckets'] ),
	'list-buckets on edit reuses the stored secret when the form secret is blank'
);
wpchill_folders_bucket_assert(
	is_array( $memory_catalog->last_connection )
		&& 'stored-secret' === $memory_catalog->last_connection['secret_key'],
	'list-buckets merges the stored secret into the catalog call'
);

$prop->setValue( null, null );
$GLOBALS['wpchill_folders_test_actions'] = array();
wpchill_folders_init(
	array(
		'text_domain' => 'wpchill-folders-test',
		'capability'  => 'upload_files',
		'storage'     => false,
	)
);
$disabled = Connections_Controller::list_buckets( $list_req );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $disabled ),
	'list-buckets is disabled when storage entitlement is false'
);
$disabled_create = Connections_Controller::create_bucket( $create_req_rest );
wpchill_folders_bucket_assert(
	wpchill_folders_bucket_is_error( $disabled_create ),
	'create-bucket is disabled when storage entitlement is false'
);

$GLOBALS['wpchill_folders_test_http']         = array();
$GLOBALS['wpchill_folders_test_http_code']    = 200;
$GLOBALS['wpchill_folders_test_http_message'] = 'OK';
$GLOBALS['wpchill_folders_test_http_body']    = '';
$tester                                       = new S3_Compatible_Connection_Tester();
$tested                                       = $tester->test(
	array(
		'endpoint'   => '',
		'region'     => 'us-west-2',
		'access_key' => 'AKIA',
		'secret_key' => 'secret',
		'bucket'     => 'test-modula-offload',
	)
);
wpchill_folders_bucket_assert( true === $tested, 'connection test succeeds after opening public read' );
$test_block  = null;
$test_policy = null;
foreach ( $GLOBALS['wpchill_folders_test_http'] as $http_row ) {
	$url = isset( $http_row['url'] ) ? (string) $http_row['url'] : '';
	if ( false !== strpos( $url, 'publicAccessBlock' ) ) {
		$test_block = $http_row;
	}
	if ( false !== strpos( $url, 'policy' ) ) {
		$test_policy = $http_row;
	}
}
wpchill_folders_bucket_assert(
	null !== $test_block && null !== $test_policy,
	'connection test opens Block Public Access and puts a public GetObject policy'
);

if ( $failures > 0 ) {
	echo "\n{$failures} failure(s)\n";
	exit( 1 );
}

echo "\nAll tests passed.\n";
exit( 0 );
