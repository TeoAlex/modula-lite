<?php
/**
 * REST: storage connections CRUD + test (storage entitlement required).
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Rest;

use WPChill\Folders\Plugin;
use WPChill\Folders\Storage\Bucket_Catalog;
use WPChill\Folders\Storage\Connection_Service;
use WPChill\Folders\Storage\Connection_Tester;
use WPChill\Folders\Storage\Option_Connection_Repository;
use WPChill\Folders\Storage\S3_Compatible_Bucket_Catalog;
use WPChill\Folders\Storage\S3_Compatible_Connection_Tester;

defined( 'ABSPATH' ) || exit;

/**
 * Class Connections_Controller
 */
final class Connections_Controller {

	/**
	 * @var Connection_Service|null
	 */
	private static $service = null;

	/**
	 * @var Connection_Tester|null
	 */
	private static $tester = null;

	/**
	 * @var Bucket_Catalog|null
	 */
	private static $catalog = null;

	/**
	 * @return void
	 */
	public static function register_routes() {
		if ( ! function_exists( 'register_rest_route' ) ) {
			return;
		}

		if ( ! self::storage_enabled() ) {
			return;
		}

		$namespace = WPCHILL_FOLDERS_REST_NAMESPACE;
		$fields    = array(
			'endpoint'   => array(
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
			),
			'region'     => array(
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
			),
			'access_key' => array(
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
			),
			'secret_key' => array(
				'required' => false,
				'type'     => 'string',
			),
			'bucket'     => array(
				'required'          => false,
				'type'              => 'string',
				'sanitize_callback' => 'sanitize_text_field',
			),
		);

		register_rest_route(
			$namespace,
			'/connections',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'list_connections' ),
					'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( __CLASS__, 'create_connection' ),
					'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
					'args'                => $fields,
				),
			)
		);

		register_rest_route(
			$namespace,
			'/connections/test',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'test_connection' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => $fields,
			)
		);

		register_rest_route(
			$namespace,
			'/connections/buckets',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'list_buckets' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => $fields,
			)
		);

		register_rest_route(
			$namespace,
			'/connections/create-bucket',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'create_bucket' ),
				'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				'args'                => $fields,
			)
		);

		register_rest_route(
			$namespace,
			'/connections/(?P<id>[a-zA-Z0-9\-]+)',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( __CLASS__, 'get_connection' ),
					'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				),
				array(
					'methods'             => 'PATCH',
					'callback'            => array( __CLASS__, 'update_connection' ),
					'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
					'args'                => $fields,
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( __CLASS__, 'delete_connection' ),
					'permission_callback' => array( Status_Controller::class, 'can_view_status' ),
				),
			)
		);
	}

	/**
	 * @param Connection_Service $service Service override (tests).
	 * @return void
	 */
	public static function set_service( Connection_Service $service ) {
		self::$service = $service;
	}

	/**
	 * @param Connection_Tester $tester Tester override (tests).
	 * @return void
	 */
	public static function set_tester( Connection_Tester $tester ) {
		self::$tester = $tester;
	}

	/**
	 * @return Connection_Service
	 */
	public static function service() {
		if ( null === self::$service ) {
			self::$service = new Connection_Service( new Option_Connection_Repository() );
		}
		return self::$service;
	}

	/**
	 * @return Connection_Tester
	 */
	public static function tester() {
		if ( null === self::$tester ) {
			self::$tester = new S3_Compatible_Connection_Tester();
		}
		return self::$tester;
	}

	/**
	 * @param Bucket_Catalog $catalog Catalog override (tests).
	 * @return void
	 */
	public static function set_catalog( Bucket_Catalog $catalog ) {
		self::$catalog = $catalog;
	}

	/**
	 * @return Bucket_Catalog
	 */
	public static function catalog() {
		if ( null === self::$catalog ) {
			self::$catalog = new S3_Compatible_Bucket_Catalog();
		}
		return self::$catalog;
	}

	/**
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function list_connections() {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$payload = self::list_connections_payload();
		return self::respond( $payload );
	}

	/**
	 * @param array $row Stored connection.
	 * @return array Public connection (secret redacted).
	 */
	public static function public_connection( array $row ) {
		$has_secret = isset( $row['secret_key'] ) && '' !== (string) $row['secret_key'];
		unset( $row['secret_key'] );
		$row['has_secret'] = $has_secret;
		return $row;
	}

	/**
	 * @return array
	 */
	public static function list_connections_payload() {
		$connections = array();
		foreach ( self::service()->list_all() as $row ) {
			$connections[] = self::public_connection( $row );
		}
		return array(
			'connections' => $connections,
		);
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function get_connection( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$id  = (string) $request->get_param( 'id' );
		$row = self::service()->find( $id );
		if ( null === $row ) {
			return self::service_error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ) );
		}

		return self::respond( self::public_connection( $row ) );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function create_connection( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$result = self::service()->create( self::body_params( $request ) );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		return self::respond( self::public_connection( $result ), 201 );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function update_connection( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$id     = (string) $request->get_param( 'id' );
		$result = self::service()->update( $id, self::body_params( $request ) );
		if ( self::is_error( $result ) ) {
			return $result;
		}
		if ( null === $result ) {
			return self::service_error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ) );
		}

		return self::respond( self::public_connection( $result ) );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function delete_connection( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$id     = (string) $request->get_param( 'id' );
		$result = self::service()->delete( $id );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		return self::respond( array( 'deleted' => true ) );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function test_connection( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$params = self::credentials_from_request( $request );
		if ( self::is_error( $params ) ) {
			return $params;
		}

		$result = self::tester()->test( $params );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		return self::respond( array( 'ok' => true ) );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function list_buckets( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$params = self::credentials_from_request( $request );
		if ( self::is_error( $params ) ) {
			return $params;
		}

		$result = self::catalog()->list_buckets( $params );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		return self::respond( array( 'buckets' => array_values( $result ) ) );
	}

	/**
	 * @param object $request Request.
	 * @return \WP_REST_Response|array|\WP_Error
	 */
	public static function create_bucket( $request ) {
		if ( ! self::storage_enabled() ) {
			return self::storage_disabled_error();
		}

		$params = self::credentials_from_request( $request );
		if ( self::is_error( $params ) ) {
			return $params;
		}

		$name   = isset( $params['bucket'] ) ? (string) $params['bucket'] : '';
		$result = self::catalog()->create_bucket( $params, $name );
		if ( self::is_error( $result ) ) {
			return $result;
		}

		return self::respond( array( 'bucket' => (string) $result ) );
	}

	/**
	 * Merge unsaved form fields with a stored connection (blank secret keeps the stored secret).
	 *
	 * @param object $request Request.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	private static function credentials_from_request( $request ) {
		$params = self::body_params( $request );
		$id     = isset( $params['id'] ) ? (string) $params['id'] : '';
		if ( '' === $id ) {
			return $params;
		}

		$existing = self::service()->find( $id );
		if ( null === $existing ) {
			return self::service_error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ) );
		}
		if ( empty( $params['secret_key'] ) ) {
			$params['secret_key'] = $existing['secret_key'];
		}

		return array_merge( $existing, $params );
	}

	/**
	 * @param object $request Request.
	 * @return array
	 */
	private static function body_params( $request ) {
		$params = array();
		if ( method_exists( $request, 'get_json_params' ) ) {
			$json = $request->get_json_params();
			if ( is_array( $json ) ) {
				$params = $json;
			}
		}

		foreach ( array( 'id', 'endpoint', 'region', 'access_key', 'secret_key', 'bucket' ) as $key ) {
			$value = $request->get_param( $key );
			if ( null !== $value && '' !== $value ) {
				$params[ $key ] = $value;
			} elseif ( null !== $value && 'endpoint' === $key ) {
				$params[ $key ] = $value;
			}
		}

		return $params;
	}

	/**
	 * @param mixed $payload Payload.
	 * @param int   $status  Status.
	 * @return \WP_REST_Response|mixed
	 */
	private static function respond( $payload, $status = 200 ) {
		if ( class_exists( '\WP_REST_Response', false ) ) {
			return new \WP_REST_Response( $payload, $status );
		}
		return $payload;
	}

	/**
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private static function storage_disabled_error() {
		return self::service_error( 'wpchill_folders_storage_disabled', __( 'Storage is not enabled.', 'wpchill-folders' ), 404 );
	}

	/**
	 * @param string $code    Code.
	 * @param string $message Message.
	 * @param int    $status  HTTP status.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private static function service_error( $code, $message, $status = 400 ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message, array( 'status' => $status ) );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}

	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
	}

	/**
	 * @return bool
	 */
	private static function storage_enabled() {
		return Plugin::is_loaded() && Plugin::instance()->config()->storage();
	}
}
