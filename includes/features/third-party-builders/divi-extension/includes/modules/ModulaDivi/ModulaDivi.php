<?php

class Modula_Divi_Module extends ET_Builder_Module {

	public $slug       = 'modula_gallery';
	public $vb_support = 'on';

	protected $module_credits
		= array(
			'module_uri' => 'https://wp-modula.com',
			'author'     => 'WPChill',
			'author_uri' => 'http://wpchill.com',
		);


	public function init() {

		$this->name   = esc_html__( 'Modula Gallery', 'modula-best-grid-gallery' );
		add_action( 'et_fb_enqueue_assets', array( $this, 'enqueue_scripts' ), 99 );

		$this->settings_modal_toggles = array(
			'general' => array(
				'toggles' => array(
					'main_content' => esc_html__( 'Modula Gallery', 'modula-best-grid-gallery' ),
				),
			),
		);

		$this->advanced_fields = array(
			'text'              => false,
			'borders'           => false,
			'max_width'         => false,
			'margin_padding'    => false,
			'button'            => false,
			'link_options'      => false,
			'module-text'       => false,
			'filters'           => false,
			'animation'         => false,
			'hover_transitions' => false
		);
	}

	public function get_fields() {

		return array(
			'gallery_select' => array(
				'label'            => esc_html__( 'Select Gallery', 'modula-best-grid-gallery' ),
				'type'             => 'select',
				'description'      => esc_html__( 'Content entered here will appear inside the module.', 'modula-best-grid-gallery' ),
				'toggle_slug'      => 'main_content',
				'options'          => Modula_Helper::get_galleries(),
				'default'          => 'none',
				'computed_affects' => array(
					'modula_images',
				),
			),
			'modula_images'  => array(
				'type'                => 'computed',
				'computed_callback'   => array( 'Modula_Divi_Module', 'render_images' ),
				'computed_depends_on' => array(
					'gallery_select',
				),
				'computed_minimum'    => array(
					'gallery_select',
				),
			),
		);
	}

	public static function render_images( $args = array(), $conditional_tags = array(), $current_page = array() ) {
		return Modula_Divi_Gallery::builder_preview( $args['gallery_select'] ?? 'none' );
	}

	public function render( $attrs, $content = null, $render_slug = null ) {
		return Modula_Divi_Gallery::render( $this->props['gallery_select'] );
	}


	public static function enqueue_scripts( $args = array(), $conditional_tags = array(), $current_page = array() ) {
		Modula_Divi_Gallery::enqueue_builder_preview_assets();
		// The builder bundle injects the computed gallery HTML without starting it, and is not rebuilt.
		// Before the script: Divi copies scripts into its app frame, where an inline one runs at once.
		wp_add_inline_script( 'modula-builder-preview', 'window.modulaBuilderPreviewContainers = ".et_pb_module.modula_gallery";', 'before' );
	}
}

new Modula_Divi_Module;
