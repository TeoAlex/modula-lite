<?php
/**
 * CLI tests: each operation advertises only the outcome results it can return (ticket 29).
 *
 * Seams: Contract::outcome(), batch_outcome(), admitting(), outcome_schema() and
 * Requests::target_result(), with every family's declared RESULTS.
 *
 * php tests/test-outcome-schemas.php
 *
 * @package Modula
 */

namespace Modula\V2\Settings {
	/** The settings catalog only feeds Proofing's nested settings object here. */
	final class Registry {
		public static function get_schema(): array {
			return array( 'proofing' => array( 'locked' => array( 'type' => 'boolean' ) ) );
		}
	}
}

namespace {
	use Modula\V2\Abilities\Album_Lifecycle;
	use Modula\V2\Abilities\Album_Members;
	use Modula\V2\Abilities\Album_Presets;
	use Modula\V2\Abilities\Albums;
	use Modula\V2\Abilities\Ai_Css;
	use Modula\V2\Abilities\Ai_Text;
	use Modula\V2\Abilities\Attachment_Lifecycle;
	use Modula\V2\Abilities\Attachments;
	use Modula\V2\Abilities\Batch;
	use Modula\V2\Abilities\Bound;
	use Modula\V2\Abilities\Collections;
	use Modula\V2\Abilities\Composition;
	use Modula\V2\Abilities\Contract;
	use Modula\V2\Abilities\Creation;
	use Modula\V2\Abilities\Diagnostics;
	use Modula\V2\Abilities\Embedded;
	use Modula\V2\Abilities\Instagram;
	use Modula\V2\Abilities\Intake;
	use Modula\V2\Abilities\Lifecycle;
	use Modula\V2\Abilities\Media_Folders;
	use Modula\V2\Abilities\Presets;
	use Modula\V2\Abilities\Proofing;
	use Modula\V2\Abilities\Proofing_Clients;
	use Modula\V2\Abilities\Proofing_Email;
	use Modula\V2\Abilities\Proofing_Selections;
	use Modula\V2\Abilities\Replacement;
	use Modula\V2\Abilities\Requests;
	use Modula\V2\Abilities\Site_Settings;
	use Modula\V2\Abilities\Storage;
	use Modula\V2\Abilities\Transfers;
	use Modula\V2\Abilities\Update;
	use Modula\V2\Abilities\Video;
	use Modula\V2\Abilities\Watermark;

	$modula_outcome_schemas_failures = 0;

	/**
	 * @param bool   $ok  Assertion.
	 * @param string $msg Label.
	 * @return void
	 */
	function modula_outcome_schemas_assert( $ok, $msg ) {
		global $modula_outcome_schemas_failures;
		if ( $ok ) {
			echo "ok - {$msg}\n";
			return;
		}
		++$modula_outcome_schemas_failures;
		echo "FAIL - {$msg}\n";
	}

	if ( ! defined( 'ABSPATH' ) ) {
		define( 'ABSPATH', true );
	}

	/**
	 * @param string $text Text.
	 * @return string
	 */
	function esc_html( $text ) {
		return htmlspecialchars( (string) $text, ENT_QUOTES );
	}

	// Ability families are one class per file: Foo_Bar lives in class-foo-bar.php.
	spl_autoload_register(
		static function ( $class_name ) {
			$prefix = 'Modula\\V2\\Abilities\\';
			if ( 0 !== strpos( $class_name, $prefix ) ) {
				return;
			}
			$file = dirname( __DIR__ ) . '/includes/v2/abilities/class-' . strtolower( str_replace( '_', '-', substr( $class_name, strlen( $prefix ) ) ) ) . '.php';
			if ( is_file( $file ) ) {
				require $file;
			}
		}
	);

	const MODULA_OUTCOME_SCHEMAS_ENVELOPE = array( 'schema_version', 'request_id', 'operation', 'status', 'code', 'message', 'reconciliation', 'expires_at', 'revision', 'blockers', 'recommendation' );

	/**
	 * Result keys an outcome object allows beyond the envelope.
	 *
	 * @param array $schema Outcome object schema.
	 * @return array<int,string>
	 */
	function modula_outcome_schemas_results( array $schema ) {
		$keys = array_diff( array_keys( $schema['properties'] ), MODULA_OUTCOME_SCHEMAS_ENVELOPE );
		sort( $keys );
		return array_values( $keys );
	}

	/**
	 * Every mutation family's operations, as Contract::is_mutation() lists them.
	 *
	 * @return array<int,string>
	 */
	function modula_outcome_schemas_operations() {
		return array_values(
			array_unique(
				array_merge(
					Proofing::mutations(),
					Proofing_Clients::mutations(),
					Proofing_Selections::mutations(),
					array( Proofing_Email::SEND, Ai_Css::GENERATE, Instagram::SYNC, Ai_Text::GENERATE, Replacement::WRITE, Attachments::UPDATE, Album_Members::OPERATION, Batch::MEDIA ),
					Watermark::mutations(),
					Video::mutations(),
					Transfers::mutations(),
					Bound::mutations(),
					Storage::mutations(),
					Diagnostics::mutations(),
					Intake::operations(),
					Site_Settings::mutations(),
					Attachment_Lifecycle::operations(),
					Collections::mutations(),
					Media_Folders::mutations(),
					Album_Lifecycle::operations(),
					Album_Presets::mutations(),
					Presets::mutations(),
					Albums::mutations(),
					array( Creation::OPERATION, Update::OPERATION, Batch::OPERATION, Composition::OPERATION, Embedded::OPERATION ),
					Lifecycle::operations()
				)
			)
		);
	}

	/**
	 * The target object rule as Requests::recover() wrote it before ticket 29, kept as the oracle.
	 *
	 * @param string $op Operation.
	 * @return string|null
	 */
	function modula_outcome_schemas_legacy_target( $op ) {
		$excluded = Ai_Text::GENERATE === $op || in_array( $op, Storage::mutations(), true ) || Replacement::WRITE === $op || in_array( $op, Attachment_Lifecycle::operations(), true ) || in_array( $op, Collections::mutations(), true ) || Attachments::UPDATE === $op || in_array( $op, Media_Folders::mutations(), true );
		if ( $excluded ) {
			return null;
		}
		$preset = in_array( $op, array_merge( Presets::mutations(), Album_Presets::mutations() ), true );
		$album  = Album_Presets::APPLY === $op || in_array( $op, Album_Lifecycle::operations(), true ) || Album_Members::OPERATION === $op || in_array( $op, Albums::mutations(), true );
		if ( $album ) {
			return 'album';
		}
		return ( $preset && Presets::APPLY !== $op ) ? 'preset' : 'gallery';
	}

	/**
	 * Every family's declared RESULTS constant (private ones included), keyed by class.
	 *
	 * @return array<string,array<int,string>>
	 */
	function modula_outcome_schemas_declarations() {
		$classes = array( Album_Lifecycle::class, Album_Members::class, Albums::class, Attachments::class, Attachment_Lifecycle::class, Bound::class, Collections::class, Diagnostics::class, Instagram::class, Intake::class, Media_Folders::class, Presets::class, Proofing::class, Proofing_Clients::class, Proofing_Email::class, Proofing_Selections::class, Replacement::class, Storage::class, Transfers::class, Video::class, Watermark::class );
		$out     = array();
		foreach ( $classes as $class_name ) {
			$out[ $class_name ] = ( new \ReflectionClassConstant( $class_name, 'RESULTS' ) )->getValue();
		}
		$out[ Contract::class ] = ( new \ReflectionClassConstant( Contract::class, 'GALLERY_RESULTS' ) )->getValue();
		return $out;
	}

	function modula_outcome_schemas_run() {
		$known = array_keys( Contract::results() );

		// The extracted target rule must match recovery's previous rule for every operation.
		$drift = array();
		foreach ( modula_outcome_schemas_operations() as $op ) {
			if ( Requests::target_result( $op ) !== modula_outcome_schemas_legacy_target( $op ) ) {
				$drift[] = $op;
			}
		}
		modula_outcome_schemas_assert( array() === $drift, 'target_result() matches the previous recovery rule for every operation' . ( $drift ? ': ' . implode( ', ', $drift ) : '' ) );

		// Declarations name only defined results, and together cover every live one.
		$declared = array( 'gallery', 'album', 'preset' );
		foreach ( modula_outcome_schemas_declarations() as $class_name => $results ) {
			modula_outcome_schemas_assert( array() === array_diff( $results, $known ), $class_name . ' declares only defined results' );
			$declared = array_merge( $declared, $results );
		}
		$undeclared = array_values( array_diff( $known, $declared, array( 'ai', 'css' ) ) );
		modula_outcome_schemas_assert( array() === $undeclared, 'every result except the retired ai/css is declared by a family' . ( $undeclared ? ': ' . implode( ', ', $undeclared ) : '' ) );

		// Unknown names fail closed.
		$threw = false;
		try {
			Contract::outcome( Update::OPERATION, array( 'galery' ) );
		} catch ( \InvalidArgumentException $error ) {
			$threw = false !== strpos( $error->getMessage(), 'galery' );
		}
		modula_outcome_schemas_assert( $threw, 'an unknown result name throws and names the key' );

		// One operation's outcome: envelope, declared results and its target object, closed.
		$update = Contract::outcome( Update::OPERATION, array( 'gallery' ) );
		modula_outcome_schemas_assert( array( 'gallery' ) === modula_outcome_schemas_results( $update ), 'update-gallery allows only gallery' );
		modula_outcome_schemas_assert( array_slice( MODULA_OUTCOME_SCHEMAS_ENVELOPE, 0, 7 ) === $update['required'], 'the seven envelope keys stay required' );
		modula_outcome_schemas_assert( false === $update['additionalProperties'], 'outcomes stay closed' );
		modula_outcome_schemas_assert( array_diff( MODULA_OUTCOME_SCHEMAS_ENVELOPE, array_keys( $update['properties'] ) ) === array(), 'every outcome carries the whole envelope' );
		modula_outcome_schemas_assert( Contract::results()['gallery'] === $update['properties']['gallery'], 'result definitions are the shared ones' );

		$cases = array(
			array( Proofing::UPDATE, array( 'proofing' ), array( 'gallery', 'proofing' ), 'proofing adds the target gallery' ),
			array( Storage::INGEST, array( 'storage' ), array( 'storage' ), 'storage gets no target object' ),
			array( Albums::CREATE, array( 'album' ), array( 'album' ), 'album writes report albums, never galleries' ),
			array( Presets::APPLY, array(), array( 'gallery' ), 'gallery preset application reports the gallery' ),
			array( Album_Presets::APPLY, array(), array( 'album' ), 'album preset application reports the album' ),
			array( Presets::name( 'create' ), array( 'preset', 'deleted_id' ), array( 'deleted_id', 'preset' ), 'gallery preset writes report presets' ),
			array( Album_Presets::name( 'delete' ), array( 'preset', 'deleted_id' ), array( 'deleted_id', 'preset' ), 'album preset writes report presets' ),
			array( Media_Folders::DELETE, array( 'folder', 'membership', 'deleted_id' ), array( 'deleted_id', 'folder', 'membership' ), 'folder writes get no target object' ),
		);
		foreach ( $cases as $case ) {
			$allowed = modula_outcome_schemas_results( Contract::outcome( $case[0], $case[1] ) );
			modula_outcome_schemas_assert( $case[2] === $allowed, $case[3] );
		}

		// Batches: an envelope plus targets, each carrying its child operations' results.
		$media    = Contract::batch_outcome( Batch::media_operations(), Batch::media_results() );
		$children = $media['properties']['targets']['items'];
		modula_outcome_schemas_assert( array( 'targets' ) === modula_outcome_schemas_results( $media ), 'a media batch reports only targets at the top' );
		modula_outcome_schemas_assert( array( 'attachment', 'collection', 'deleted_id', 'id' ) === modula_outcome_schemas_results( $children ), 'media targets carry attachment, collection and deleted_id' );
		modula_outcome_schemas_assert( 25 === $media['properties']['targets']['maxItems'] && false === $children['additionalProperties'], 'targets stay bounded and closed' );
		$galleries = Contract::batch_outcome( array( Update::OPERATION ), array( 'gallery' ) );
		modula_outcome_schemas_assert( array( 'gallery', 'id' ) === modula_outcome_schemas_results( $galleries['properties']['targets']['items'] ), 'gallery batch targets carry gallery' );
		$albums = Contract::batch_outcome( array( Album_Presets::APPLY ), array() );
		modula_outcome_schemas_assert( array( 'album', 'id' ) === modula_outcome_schemas_results( $albums['properties']['targets']['items'] ), 'album preset batch targets carry album' );

		// A blocked read explanation carries only the envelope.
		$read = Contract::admitting( Contract::object( array( 'schema_version' => array( 'type' => 'string' ) ) ) );
		modula_outcome_schemas_assert( array() === modula_outcome_schemas_results( $read['oneOf'][1] ), 'read explanations allow no result object' );

		// Recovery can return any stored outcome, batches included.
		$union = Contract::outcome_schema();
		$all   = array_merge( $known, array( 'targets' ) );
		sort( $all );
		$allowed = modula_outcome_schemas_results( $union );
		modula_outcome_schemas_assert( $all === $allowed, 'recover-request keeps every result and targets' );
		$child = $union['properties']['targets']['items'];
		modula_outcome_schemas_assert( ! isset( $child['properties']['targets'] ) && isset( $child['properties']['id'] ), 'union targets carry an id and never nest targets' );
	}

	modula_outcome_schemas_run();

	echo $modula_outcome_schemas_failures ? "\n{$modula_outcome_schemas_failures} failed\n" : "\nall passed\n";
	exit( $modula_outcome_schemas_failures ? 1 : 0 );
}
