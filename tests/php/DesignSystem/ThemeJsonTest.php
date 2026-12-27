<?php

use Webora\Blocks\DesignSystem\Tokens;

class ThemeJsonTest extends WP_UnitTestCase {

	private $original_theme;

	public function set_up(): void {
		parent::set_up();
		$this->original_theme = get_stylesheet();
		delete_option( Tokens::OPTION );
		wp_clean_theme_json_cache();
	}

	public function tear_down(): void {
		delete_option( Tokens::OPTION );
		remove_theme_support( 'editor-color-palette' );
		switch_theme( $this->original_theme );
		wp_clean_theme_json_cache();
		parent::tear_down();
	}

	private function theme_presets( string $path ): array {
		// Presets come grouped by origin: default, theme, custom.
		$presets = wp_get_global_settings( explode( '.', $path ), array( 'origin' => 'theme' ) );
		return $presets['theme'] ?? array();
	}

	private function theme_slugs( string $path ): array {
		return wp_list_pluck( $this->theme_presets( $path ), 'slug' );
	}

	private function save_primary(): void {
		$saved = Tokens::save(
			array(
				'colors'  => array( array( 'slug' => 'primary', 'name' => 'Primary', 'color' => '#1e40af' ) ),
				'spacing' => array( array( 'slug' => '40', 'name' => '40', 'size' => '1.5rem' ) ),
			),
			Tokens::get()['revision']
		);
		$this->assertIsArray( $saved );
	}

	public function test_block_theme_presets_are_kept_and_ours_added(): void {
		switch_theme( 'twentytwentyfour' );
		wp_clean_theme_json_cache();
		$before = $this->theme_slugs( 'color.palette' );
		$this->assertNotEmpty( $before );

		$this->save_primary();
		$after = $this->theme_slugs( 'color.palette' );

		$this->assertSame( array_merge( $before, array( 'webora-primary' ) ), $after );
		$this->assertContains( 'webora-40', $this->theme_slugs( 'spacing.spacingSizes' ) );
		$this->assertStringContainsString( '--wp--preset--color--webora-primary: #1e40af', wp_get_global_stylesheet( array( 'variables' ) ) );
	}

	public function test_classic_theme_supports_palette_is_kept(): void {
		// PHPUnit does not load the switched theme's functions.php, so the
		// classic theme's add_theme_support() call is made here.
		switch_theme( 'twentytwentyone' );
		add_theme_support(
			'editor-color-palette',
			array(
				array( 'name' => 'Black', 'slug' => 'black', 'color' => '#000000' ),
				array( 'name' => 'White', 'slug' => 'white', 'color' => '#ffffff' ),
			)
		);
		wp_clean_theme_json_cache();
		$this->assertFalse( wp_theme_has_theme_json() );
		$theme_slugs = array( 'black', 'white' );

		$this->save_primary();
		$after = $this->theme_slugs( 'color.palette' );

		foreach ( $theme_slugs as $slug ) {
			$this->assertContains( $slug, $after );
		}
		$this->assertContains( 'webora-primary', $after );
	}

	public function test_no_tokens_leaves_theme_data_untouched(): void {
		switch_theme( 'twentytwentyfour' );
		wp_clean_theme_json_cache();
		$palette = $this->theme_presets( 'color.palette' );
		$sizes   = $this->theme_presets( 'spacing.spacingSizes' );

		$this->save_primary();
		Tokens::save( array(), Tokens::get()['revision'] );

		$this->assertSame( $palette, $this->theme_presets( 'color.palette' ) );
		$this->assertSame( $sizes, $this->theme_presets( 'spacing.spacingSizes' ) );
	}

	public function test_save_increments_revision_and_refreshes_settings(): void {
		switch_theme( 'twentytwentyfour' );
		$this->save_primary();
		$this->save_primary();
		$this->assertSame( 2, Tokens::get()['revision'] );
		$this->assertSame( 1, count( array_keys( $this->theme_slugs( 'color.palette' ), 'webora-primary', true ) ) );
	}

	public function test_child_theme_keeps_parent_presets(): void {
		register_theme_directory( dirname( __DIR__, 2 ) . '/fixtures/themes' );
		search_theme_directories( true );
		wp_clean_themes_cache();
		switch_theme( 'twentytwentyfour' );
		wp_clean_theme_json_cache();
		$parent = $this->theme_slugs( 'color.palette' );

		switch_theme( 'webora-child' );
		$this->assertSame( 'twentytwentyfour', get_template() );
		wp_clean_theme_json_cache();
		$this->save_primary();

		$this->assertSame( array_merge( $parent, array( 'webora-primary' ) ), $this->theme_slugs( 'color.palette' ) );
	}

	public function test_global_styles_copy_of_the_palette_gets_current_tokens(): void {
		// Core creates the user's global styles post only for users who can edit them.
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
		switch_theme( 'twentytwentyfour' );
		wp_clean_theme_json_cache();
		$this->save_primary();
		$theme = $this->theme_presets( 'color.palette' );
		$stale = array_merge( $theme, array( array( 'slug' => 'webora-old', 'name' => 'Old', 'color' => '#999999' ) ) );

		// The Site Editor saves the edited theme palette into the user's global styles.
		$post = WP_Theme_JSON_Resolver::get_user_data_from_wp_global_styles( wp_get_theme(), true );
		wp_update_post(
			array(
				'ID'           => $post['ID'],
				'post_content' => wp_json_encode(
					array(
						'version'                     => WP_Theme_JSON::LATEST_SCHEMA,
						'isGlobalStylesUserThemeJSON' => true,
						'settings'                    => array( 'color' => array( 'palette' => array( 'theme' => $stale ) ) ),
					)
				),
			)
		);
		wp_clean_theme_json_cache();

		$merged = wp_list_pluck( wp_get_global_settings( array( 'color', 'palette' ) )['theme'], 'slug' );
		$this->assertContains( 'webora-primary', $merged );
		$this->assertNotContains( 'webora-old', $merged );
		$this->assertContains( $theme[0]['slug'], $merged );
	}
}
