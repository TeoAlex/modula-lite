<?php
/**
 * Storage connection application service.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Connection_Service
 */
final class Connection_Service {

	/**
	 * @var Connection_Repository
	 */
	private $repository;

	/**
	 * @param Connection_Repository $repository Repository.
	 */
	public function __construct( Connection_Repository $repository ) {
		$this->repository = $repository;
	}

	/**
	 * @param array $input Raw connection fields.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	public function create( array $input ) {
		$normalized = $this->normalize( $input, true );
		if ( $this->is_error( $normalized ) ) {
			return $normalized;
		}

		return $this->repository->insert( $normalized );
	}

	/**
	 * @return array<int, array>
	 */
	public function list_all() {
		return $this->repository->all();
	}

	/**
	 * @param string $id Connection id.
	 * @return array|null
	 */
	public function find( $id ) {
		return $this->repository->find( (string) $id );
	}

	/**
	 * @param string $id    Connection id.
	 * @param array  $input Partial fields.
	 * @return array|\WP_Error|array{code:string,message:string}|null
	 */
	public function update( $id, array $input ) {
		$existing = $this->repository->find( (string) $id );
		if ( null === $existing ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ) );
		}

		$merged = array_merge( $existing, $input );
		// Empty secret on update means "keep existing".
		if ( array_key_exists( 'secret_key', $input ) && '' === trim( (string) $input['secret_key'] ) ) {
			$merged['secret_key'] = $existing['secret_key'];
		}

		$normalized = $this->normalize( $merged, false );
		if ( $this->is_error( $normalized ) ) {
			return $normalized;
		}

		return $this->repository->update( (string) $id, $normalized );
	}

	/**
	 * @param string $id Connection id.
	 * @return true|\WP_Error|array{code:string,message:string}
	 */
	public function delete( $id ) {
		$deleted = $this->repository->delete( (string) $id );
		if ( ! $deleted ) {
			return $this->error( 'wpchill_folders_connection_not_found', __( 'Storage connection not found.', 'wpchill-folders' ) );
		}
		return true;
	}

	/**
	 * @param array $input   Raw fields.
	 * @param bool  $creating Whether secret is required.
	 * @return array|\WP_Error|array{code:string,message:string}
	 */
	private function normalize( array $input, $creating ) {
		$endpoint   = isset( $input['endpoint'] ) ? sanitize_text_field( (string) $input['endpoint'] ) : '';
		$region     = isset( $input['region'] ) ? sanitize_text_field( (string) $input['region'] ) : '';
		$access_key = isset( $input['access_key'] ) ? sanitize_text_field( (string) $input['access_key'] ) : '';
		$secret_key = isset( $input['secret_key'] ) ? (string) $input['secret_key'] : '';
		$bucket     = isset( $input['bucket'] ) ? sanitize_text_field( (string) $input['bucket'] ) : '';

		if ( '' === $bucket ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Bucket is required.', 'wpchill-folders' ) );
		}
		if ( '' === $region ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Region is required.', 'wpchill-folders' ) );
		}
		if ( '' === $access_key ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Access key is required.', 'wpchill-folders' ) );
		}
		if ( $creating && '' === trim( $secret_key ) ) {
			return $this->error( 'wpchill_folders_connection_invalid', __( 'Secret key is required.', 'wpchill-folders' ) );
		}

		return array(
			'endpoint'   => $endpoint,
			'region'     => $region,
			'access_key' => $access_key,
			'secret_key' => $secret_key,
			'bucket'     => $bucket,
		);
	}

	/**
	 * @param mixed $value Value.
	 * @return bool
	 */
	private function is_error( $value ) {
		if ( is_object( $value ) && is_a( $value, 'WP_Error' ) ) {
			return true;
		}
		return is_array( $value ) && isset( $value['code'], $value['message'] );
	}

	/**
	 * @param string $code    Error code.
	 * @param string $message Message.
	 * @return \WP_Error|array{code:string,message:string}
	 */
	private function error( $code, $message ) {
		if ( class_exists( '\WP_Error', false ) ) {
			return new \WP_Error( $code, $message );
		}
		return array(
			'code'    => $code,
			'message' => $message,
		);
	}
}
