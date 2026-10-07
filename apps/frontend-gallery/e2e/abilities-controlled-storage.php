<?php
/** Run-owned HTTP provider substitute. Real SQL, files, abilities and MCP remain in use. */
defined( 'ABSPATH' ) || exit;

function modula_e2e_controlled_storage_run(): string {
	$lock  = get_option( 'modula_wordpress_e2e_lock' );
	$token = defined( 'WP_CLI' ) && WP_CLI ? getenv( 'MODULA_E2E_RUN' ) : sanitize_text_field( wp_unslash( $_SERVER['HTTP_X_MODULA_E2E_RUN'] ?? '' ) );
	return is_array( $lock ) && ! empty( $lock['controlled_storage'] ) && $token === $lock['run'] ? $token : '';
}

add_filter(
	'pre_option_wpchill_folders_storage_connections',
	static function ( $previous ) {
		$run = modula_e2e_controlled_storage_run();
		if ( '' === $run ) {
			return $previous;
		}
		return array(
			$run => array(
				'id'         => $run,
				'name'       => 'Controlled owned storage',
				'type'       => 's3',
				'endpoint'   => 'https://storage.modula-e2e.invalid',
				'bucket'     => 'owned',
				'region'     => 'us-east-1',
				'access_key' => 'synthetic',
				'secret_key' => 'synthetic',
			),
		);
	}
);

function modula_e2e_storage_response( int $status, string $body = '', array $headers = array() ): array {
	return array(
		'response' => array(
			'code'    => $status,
			'message' => 'Controlled storage',
		),
		'body'     => $body,
		'headers'  => $headers,
		'cookies'  => array(),
	);
}

function modula_e2e_storage_read( string $path ) {
	// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Simulated provider bytes are local files; an HTTP alternative cannot read them.
	$bytes = file_get_contents( $path );
	return false === $bytes ? new WP_Error( 'controlled_storage_failed', 'Owned provider bytes unavailable.' ) : $bytes;
}

function modula_e2e_storage_list( string $directory, array $query ) {
	$prefix = $query['prefix'] ?? '';
	$rows   = array();
	$paths  = glob( $directory . '/*.json' );
	if ( ! is_array( $paths ) ) {
		return new WP_Error( 'controlled_storage_failed', 'Owned provider listing failed.' );
	}
	foreach ( $paths as $path ) {
		$bytes = modula_e2e_storage_read( $path );
		if ( is_wp_error( $bytes ) ) {
			return $bytes;
		}
		$row = json_decode( $bytes, true );
		if ( ! is_array( $row ) || ! is_string( $row['key'] ?? null ) || '' === $row['key'] ) {
			return new WP_Error( 'controlled_storage_failed', 'Owned provider manifest is invalid.' );
		}
		$key = $row['key'];
		if ( 0 !== strpos( $key, $prefix ) ) {
			continue;
		}
		$tail           = substr( $key, strlen( $prefix ) );
		$slash          = strpos( $tail, '/' );
		$entry          = false === $slash ? $key : $prefix . substr( $tail, 0, $slash + 1 );
		$rows[ $entry ] = false === $slash ? 'Contents' : 'CommonPrefixes';
	}
	ksort( $rows );
	$offset = (int) ( $query['continuation-token'] ?? 0 );
	$limit  = (int) ( $query['max-keys'] ?? 1000 );
	$page   = array_slice( $rows, $offset, $limit, true );
	$more   = $offset + count( $page ) < count( $rows );
	$xml    = '<ListBucketResult><IsTruncated>' . ( $more ? 'true' : 'false' ) . '</IsTruncated>';
	foreach ( $page as $key => $kind ) {
		$tag  = 'Contents' === $kind ? 'Key' : 'Prefix';
		$xml .= '<' . $kind . '><' . $tag . '>' . htmlspecialchars( $key, ENT_XML1 ) . '</' . $tag . '></' . $kind . '>';
	}
	if ( $more ) {
		$xml .= '<NextContinuationToken>' . ( $offset + count( $page ) ) . '</NextContinuationToken>';
	}
	return modula_e2e_storage_response( 200, $xml . '</ListBucketResult>' );
}

add_filter(
	'pre_http_request',
	static function ( $previous, $args, $url ) {
		$run = modula_e2e_controlled_storage_run();
		if ( '' === $run || false !== $previous ) {
			return $previous;
		}
		$parts = wp_parse_url( $url );
		if ( 'storage.modula-e2e.invalid' !== ( $parts['host'] ?? '' ) ) {
			return in_array( $parts['host'] ?? '', array( 'localhost', '127.0.0.1' ), true ) ? $previous : new WP_Error( 'controlled_external_request_refused', 'No external provider request is authorized in this run.' );
		}
		$directory = wp_upload_dir()['basedir'] . '/' . $run . '/controlled-storage';
		if ( ! wp_mkdir_p( $directory ) ) {
			return new WP_Error( 'controlled_storage_failed', 'Owned storage directory unavailable.' );
		}
		parse_str( $parts['query'] ?? '', $query );
		if ( isset( $query['list-type'] ) ) {
			return modula_e2e_storage_list( $directory, $query );
		}
		$key = substr( rawurldecode( $parts['path'] ), strlen( '/owned/' ) );
		if ( 0 !== strpos( $parts['path'], '/owned/' ) || ( 0 !== strpos( $key, $run . '/' ) && 0 !== strpos( $key, $run . '-' ) ) ) {
			return new WP_Error( 'controlled_storage_ownership', 'Object is outside the owned fixture.' );
		}
		$path    = $directory . '/' . hash( 'sha256', $key );
		$exists  = is_file( $path );
		$headers = array_change_key_case( (array) $args['headers'] );
		$etag    = '';
		if ( $exists ) {
			$hash = hash_file( 'sha256', $path );
			if ( false === $hash ) {
				return new WP_Error( 'controlled_storage_failed', 'Owned provider identity unavailable.' );
			}
			$etag = '"' . $hash . '"';
		}
		if ( ( '*' === ( $headers['if-none-match'] ?? '' ) && $exists ) || ( isset( $headers['if-match'] ) && $headers['if-match'] !== $etag ) ) {
			return modula_e2e_storage_response( 412 );
		}
		switch ( $args['method'] ) {
			case 'PUT':
				$body = (string) $args['body'];
				// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- LOCK_EX is required for shared CLI/FPM provider effects; WP_Filesystem has no lock flag.
				if ( strlen( $body ) !== file_put_contents( $path, $body, LOCK_EX ) || false === file_put_contents( $path . '.json', wp_json_encode( array( 'key' => $key ) ), LOCK_EX ) ) {
					return new WP_Error( 'controlled_storage_failed', 'Owned provider write failed.' );
				}
				return modula_e2e_storage_response( 200 );
			case 'DELETE':
				// phpcs:ignore WordPress.WP.AlternativeFunctions.unlink_unlink -- wp_delete_file has no failure result; the provider must report failed deletion.
				if ( $exists && ( ! unlink( $path ) || ! unlink( $path . '.json' ) ) ) {
					return new WP_Error( 'controlled_storage_failed', 'Owned provider delete failed.' );
				}
				return modula_e2e_storage_response( 204 );
			case 'HEAD':
			case 'GET':
				if ( ! $exists ) {
					return modula_e2e_storage_response( 404 );
				}
				$bytes = modula_e2e_storage_read( $path );
				if ( is_wp_error( $bytes ) ) {
					return $bytes;
				}
				return modula_e2e_storage_response(
					200,
					'GET' === $args['method'] ? $bytes : '',
					array(
						'etag'           => $etag,
						'content-length' => strlen( $bytes ),
					)
				);
			default:
				return new WP_Error( 'controlled_storage_method', 'Unsupported provider method.' );
		}
	},
	99,
	3
);

$modula_storage_profile = defined( 'WP_CLI' ) && WP_CLI ? getenv( 'MODULA_E2E_STORAGE_PROFILE' ) : sanitize_text_field( wp_unslash( $_SERVER['HTTP_X_MODULA_E2E_STORAGE_PROFILE'] ?? '' ) );
if ( '' !== modula_e2e_controlled_storage_run() ) {
	if ( 'no-storage' === $modula_storage_profile ) {
		// Use the actual Lite host initialization rather than fabricating a policy result.
		add_action(
			'plugins_loaded',
			static function () {
				remove_action( 'plugins_loaded', 'modula_pro_init_wpchill_folders', 5 );
			},
			-999
		);
	}
	if ( 'admission-loss' === $modula_storage_profile ) {
		$modula_admission_entered = false;
		add_filter(
			'query',
			static function ( $sql ) use ( &$modula_admission_entered ) {
				if ( ! $modula_admission_entered && 0 === strpos( $sql, 'SELECT GET_LOCK(' ) ) {
					$modula_admission_entered = true;
					// Public registration starts a fresh contribution context at mutex admission.
					\Modula\V2\Abilities\Providers::contribute( array() );
				}
				return $sql;
			}
		);
		add_filter(
			'modula_ability_provider_contributions',
			static function ( $contributions ) use ( &$modula_admission_entered ) {
				if ( ! $modula_admission_entered ) {
					return $contributions;
				}
				$names = array_merge( \Modula\V2\Abilities\Storage::names(), \Modula\V2\Abilities\Transfers::names() );
				foreach ( $contributions as &$contribution ) {
					if ( empty( $contribution['explanatory'] ) ) {
						$contribution['operations'] = array_diff_key( $contribution['operations'] ?? array(), array_flip( $names ) );
					}
				}
				unset( $contribution );
				return $contributions;
			},
			200
		);
	}
	if ( 'denied' === $modula_storage_profile ) {
		add_filter(
			'map_meta_cap',
			static function ( $caps, $cap, $user, $args ) {
				$lock = get_option( 'modula_wordpress_e2e_lock' );
				if ( 'read_post' === $cap && in_array( (int) ( $args[0] ?? 0 ), $lock['controlled_retained_ids'] ?? array(), true ) ) {
					return array( 'do_not_allow' );
				}
				return $caps;
			},
			100,
			4
		);
	}
}
unset( $modula_storage_profile );
