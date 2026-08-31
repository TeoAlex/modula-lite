<?php
/**
 * Listing Try the beta + Add New editor choice.
 *
 * @package Modula
 */

namespace Modula\V2\Admin;

defined( 'ABSPATH' ) || exit;

/**
 * Class Beta_Gallery_Admin
 */
class Beta_Gallery_Admin {

	public const QUERY_ARG = 'modula_editor';

	/**
	 * @return void
	 */
	public static function init() {
		if ( ! is_admin() ) {
			return;
		}

		add_action( 'admin_action_modula_try_beta_gallery', array( __CLASS__, 'handle_try_beta' ) );
		add_action( 'admin_action_modula_convert_to_beta_gallery', array( __CLASS__, 'handle_convert_to_beta' ) );
		add_action( 'admin_action_modula_gallery_editor_choice', array( __CLASS__, 'handle_editor_choice' ) );
		add_action( 'current_screen', array( __CLASS__, 'apply_create_choice' ), 5 );
		add_filter( 'post_row_actions', array( __CLASS__, 'filter_row_actions' ), 11, 2 );
		add_filter( 'display_post_states', array( __CLASS__, 'filter_post_states' ), 10, 2 );
		add_filter( 'admin_body_class', array( __CLASS__, 'filter_body_class' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
		add_action( 'admin_footer', array( __CLASS__, 'render_create_modal' ) );
	}

	/**
	 * Duplicate a classic gallery as a Beta gallery and open the gallery editor.
	 *
	 * @return void
	 */
	public static function handle_try_beta() {
		$post_id = isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0;
		if ( ! $post_id ) {
			wp_die( esc_html__( 'No gallery to duplicate has been supplied!', 'modula-best-grid-gallery' ) );
		}

		check_admin_referer( 'try-beta-gallery_' . $post_id );

		if ( ! current_user_can( 'edit_post', $post_id ) || 'modula-gallery' !== get_post_type( $post_id ) ) {
			wp_die( esc_html__( 'You are not allowed to duplicate this gallery.', 'modula-best-grid-gallery' ) );
		}

		if ( \Modula\V2\Beta_Settings::is_beta_gallery( $post_id ) ) {
			wp_safe_redirect( admin_url( 'post.php?action=edit&post=' . $post_id ) );
			exit;
		}

		$post = get_post( $post_id );
		if ( ! $post ) {
			wp_die( esc_html__( 'Copy creation failed, could not find original:', 'modula-best-grid-gallery' ) . ' ' . (string) $post_id );
		}

		$new_id = modula_duplicate_gallery_create_duplicate( $post, $post->post_status );
		if ( ! $new_id || is_wp_error( $new_id ) ) {
			wp_die( esc_html__( 'Copy creation failed, could not find original:', 'modula-best-grid-gallery' ) . ' ' . (string) $post_id );
		}

		\Modula\V2\Beta_Settings::mark_as_beta_gallery( (int) $new_id );

		wp_safe_redirect( admin_url( 'post.php?action=edit&post=' . (int) $new_id ) );
		exit;
	}

	/**
	 * Mark a classic gallery as Beta in place and open the gallery editor.
	 *
	 * @return void
	 */
	public static function handle_convert_to_beta() {
		$post_id = isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0;
		if ( ! $post_id ) {
			wp_die( esc_html__( 'No gallery to convert has been supplied!', 'modula-best-grid-gallery' ) );
		}

		check_admin_referer( 'convert-to-beta-gallery_' . $post_id );

		if ( ! current_user_can( 'edit_post', $post_id ) || 'modula-gallery' !== get_post_type( $post_id ) ) {
			wp_die( esc_html__( 'You are not allowed to convert this gallery.', 'modula-best-grid-gallery' ) );
		}

		if ( \Modula\V2\Beta_Settings::is_beta_gallery( $post_id ) ) {
			wp_safe_redirect( admin_url( 'post.php?action=edit&post=' . $post_id ) );
			exit;
		}

		\Modula\V2\Beta_Settings::mark_as_beta_gallery( $post_id );

		wp_safe_redirect( admin_url( 'post.php?action=edit&post=' . $post_id ) );
		exit;
	}

	/**
	 * Bookmark / in-place Add New: apply choice to the auto-draft and open the right editor.
	 *
	 * @return void
	 */
	public static function handle_editor_choice() {
		$post_id = isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0;
		$choice  = isset( $_GET['choice'] ) ? sanitize_key( wp_unslash( $_GET['choice'] ) ) : '';

		check_admin_referer( 'modula-gallery-editor-choice_' . $post_id );

		if ( ! $post_id || ! current_user_can( 'edit_post', $post_id ) || 'modula-gallery' !== get_post_type( $post_id ) ) {
			wp_die( esc_html__( 'You are not allowed to create this gallery.', 'modula-best-grid-gallery' ) );
		}

		if ( 'beta' === $choice ) {
			\Modula\V2\Beta_Settings::mark_as_beta_gallery( $post_id );
		}

		wp_safe_redirect( admin_url( 'post.php?action=edit&post=' . $post_id ) );
		exit;
	}

	/**
	 * Consume one-shot query arg from the listing modal onto the auto-draft.
	 *
	 * @param \WP_Screen $screen Current screen.
	 * @return void
	 */
	public static function apply_create_choice( $screen ) {
		if ( ! $screen instanceof \WP_Screen ) {
			return;
		}
		if ( 'post' !== $screen->base || 'add' !== $screen->action || 'modula-gallery' !== $screen->post_type ) {
			return;
		}

		if ( ! isset( $_GET['_wpnonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ), 'modula-gallery-create-choice' ) ) {
			return;
		}

		$choice = isset( $_GET[ self::QUERY_ARG ] ) ? sanitize_key( wp_unslash( $_GET[ self::QUERY_ARG ] ) ) : '';
		if ( 'beta' !== $choice ) {
			return;
		}

		global $post;
		if ( ! $post || empty( $post->ID ) || 'modula-gallery' !== $post->post_type ) {
			return;
		}

		if ( ! current_user_can( 'edit_post', (int) $post->ID ) ) {
			return;
		}

		\Modula\V2\Beta_Settings::mark_as_beta_gallery( (int) $post->ID );
	}

	/**
	 * @param string $classes Body classes.
	 * @return string
	 */
	public static function filter_body_class( $classes ) {
		if ( self::is_awaiting_editor_choice() ) {
			$classes .= ' modula-awaiting-editor-choice';
		}
		return $classes;
	}

	/**
	 * post-new.php without a choice: block both editors.
	 *
	 * @return bool
	 */
	public static function is_awaiting_editor_choice() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'post' !== $screen->base || 'add' !== $screen->action || 'modula-gallery' !== $screen->post_type ) {
			return false;
		}
		if ( \Modula\V2\Beta_Settings::is_beta_gallery( \Modula\V2\Beta_Settings::current_gallery_id() ) ) {
			return false;
		}
		$choice = isset( $_GET[ self::QUERY_ARG ] ) ? sanitize_key( wp_unslash( $_GET[ self::QUERY_ARG ] ) ) : '';
		$nonce  = isset( $_GET['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ) : '';
		if ( ! $nonce || ! wp_verify_nonce( $nonce, 'modula-gallery-create-choice' ) ) {
			return true;
		}
		return 'classic' !== $choice && 'beta' !== $choice;
	}

	/**
	 * @param string $hook_suffix Current admin hook.
	 * @return void
	 */
	public static function enqueue( $hook_suffix ) {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'modula-gallery' !== $screen->post_type ) {
			return;
		}

		$on_list    = ( 'edit.php' === $hook_suffix );
		$on_new     = ( 'post-new.php' === $hook_suffix );
		$on_listing = ( 'modula-gallery_page_' . \Modula\V2\Rest\Listing_Controller::PAGE_SLUG === $hook_suffix );
		if ( ! $on_list && ! $on_new && ! $on_listing ) {
			return;
		}

		wp_enqueue_style(
			'modula-beta-gallery',
			MODULA_URL . 'assets/css/admin/modula-beta-gallery.css',
			array(),
			MODULA_LITE_VERSION
		);

		wp_enqueue_script(
			'modula-beta-gallery-create',
			MODULA_URL . 'assets/js/admin/modula-beta-gallery-create.js',
			array(),
			MODULA_LITE_VERSION,
			true
		);

		$post_id    = \Modula\V2\Beta_Settings::current_gallery_id();
		$choice_url = '';
		if ( $post_id ) {
			$choice_url = add_query_arg(
				array(
					'action'   => 'modula_gallery_editor_choice',
					'post'     => $post_id,
					'_wpnonce' => wp_create_nonce( 'modula-gallery-editor-choice_' . $post_id ),
				),
				admin_url( 'admin.php' )
			);
		}
		wp_localize_script(
			'modula-beta-gallery-create',
			'modulaBetaGalleryCreate',
			array(
				'awaitingChoice' => self::is_awaiting_editor_choice(),
				'listUrl'        => \Modula\V2\Rest\Listing_Controller::admin_url(),
				'postNewBase'    => admin_url( 'post-new.php?post_type=modula-gallery' ),
				'queryArg'       => self::QUERY_ARG,
				'createNonce'    => wp_create_nonce( 'modula-gallery-create-choice' ),
				'choiceUrl'      => $choice_url,
				'convertConfirm' => __( 'Convert this gallery to the new editor? Its shortcode and URL stay the same.', 'modula-best-grid-gallery' ),
			)
		);
	}

	/**
	 * @return void
	 */
	public static function render_create_modal() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'modula-gallery' !== $screen->post_type ) {
			return;
		}
		$on_listing = ( 'modula-gallery_page_' . \Modula\V2\Rest\Listing_Controller::PAGE_SLUG === $screen->id );
		if ( 'edit' !== $screen->base && 'post' !== $screen->base && ! $on_listing ) {
			return;
		}
		?>
		<div id="modula-beta-create-modal" class="modula-beta-create-modal" hidden>
			<div class="modula-beta-create-modal__backdrop" data-modula-beta-dismiss></div>
			<div class="modula-beta-create-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="modula-beta-create-modal-title">
				<h2 id="modula-beta-create-modal-title"><?php esc_html_e( 'Choose an editor', 'modula-best-grid-gallery' ); ?></h2>
				<p><?php esc_html_e( 'Use the new editor for the modern gallery experience, or the classic editor.', 'modula-best-grid-gallery' ); ?></p>
				<p class="modula-beta-create-modal__actions">
					<button type="button" class="button button-primary" data-modula-beta-choice="beta"><?php esc_html_e( 'Use the new editor', 'modula-best-grid-gallery' ); ?></button>
					<button type="button" class="button" data-modula-beta-choice="classic"><?php esc_html_e( 'Use the classic editor', 'modula-best-grid-gallery' ); ?></button>
				</p>
			</div>
		</div>
		<?php
	}

	/**
	 * Always-visible control next to the gallery title (same place as Draft / Password protected).
	 *
	 * @param array<string, string> $post_states States after the title.
	 * @param \WP_Post              $post        Current post.
	 * @return array<string, string>
	 */
	public static function filter_post_states( $post_states, $post ) {
		if ( ! $post instanceof \WP_Post || 'modula-gallery' !== $post->post_type ) {
			return $post_states;
		}

		if ( \Modula\V2\Beta_Settings::is_beta_gallery( $post->ID ) ) {
			$post_states['modula_beta'] = '<span class="modula-beta-badge">' . esc_html__( 'Beta', 'modula-best-grid-gallery' ) . '</span>';
			return $post_states;
		}

		if ( current_user_can( 'edit_post', $post->ID ) ) {
			$post_states['try_beta_modula'] = self::try_beta_link_html( $post->ID, 'button button-small modula-try-beta' );
		}

		return $post_states;
	}

	/**
	 * Hover row action on classic galleries (same control as the Beta column).
	 *
	 * @param array<string, string> $actions Row actions.
	 * @param \WP_Post              $post    Current post.
	 * @return array<string, string>
	 */
	public static function filter_row_actions( $actions, $post ) {
		if ( ! $post instanceof \WP_Post || 'modula-gallery' !== $post->post_type ) {
			return $actions;
		}
		if ( ! current_user_can( 'edit_post', $post->ID ) ) {
			return $actions;
		}
		if ( \Modula\V2\Beta_Settings::is_beta_gallery( $post->ID ) ) {
			return $actions;
		}

		$link = self::try_beta_link_html( $post->ID );

		if ( isset( $actions['duplicate_modula'] ) ) {
			$out = array();
			foreach ( $actions as $key => $html ) {
				$out[ $key ] = $html;
				if ( 'duplicate_modula' === $key ) {
					$out['try_beta_modula'] = $link;
				}
			}
			return $out;
		}

		$actions['try_beta_modula'] = $link;
		return $actions;
	}

	/**
	 * Anchored Try the beta control.
	 *
	 * @param int    $post_id Gallery post ID.
	 * @param string $class   Optional extra class attribute.
	 * @return string
	 */
	private static function try_beta_link_html( $post_id, $class = '' ) {
		$class_attr = '' !== $class ? ' class="' . esc_attr( $class ) . '"' : '';
		return '<a href="' . esc_url( self::try_beta_url( $post_id ) ) . '"' . $class_attr . '>' . esc_html__( 'Try the beta', 'modula-best-grid-gallery' ) . '</a>';
	}

	/**
	 * Try the beta URL for a listing row.
	 *
	 * @param int $post_id Gallery post ID.
	 * @return string
	 */
	public static function try_beta_url( $post_id ) {
		$post_id = absint( $post_id );
		return wp_nonce_url(
			admin_url( 'admin.php?action=modula_try_beta_gallery&post=' . $post_id ),
			'try-beta-gallery_' . $post_id
		);
	}

	/**
	 * Convert to beta URL for a listing row (in-place, same post ID).
	 *
	 * @param int $post_id Gallery post ID.
	 * @return string
	 */
	public static function convert_to_beta_url( $post_id ) {
		$post_id = absint( $post_id );
		return wp_nonce_url(
			admin_url( 'admin.php?action=modula_convert_to_beta_gallery&post=' . $post_id ),
			'convert-to-beta-gallery_' . $post_id
		);
	}
}
