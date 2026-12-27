<?php

use Webora\Blocks\DesignSystem\Tokens;

class TokensTest extends WP_UnitTestCase {

	public function tear_down(): void {
		delete_option( Tokens::OPTION );
		parent::tear_down();
	}

	private function valid(): array {
		return array(
			'colors'    => array( array( 'slug' => 'primary', 'name' => ' Primary ', 'color' => '#1E40AF' ) ),
			'gradients' => array( array( 'slug' => 'sunset', 'name' => 'Sunset', 'gradient' => 'linear-gradient(135deg,#f97316 0%,#db2777 100%)' ) ),
			'fontSizes' => array( array( 'slug' => 'xl', 'name' => 'XL', 'size' => '2rem', 'fluid' => array( 'min' => '1.5rem', 'max' => '2rem' ) ) ),
			'spacing'   => array( array( 'slug' => '40', 'name' => '40', 'size' => '1.5rem' ) ),
			'shadows'   => array( array( 'slug' => 'soft', 'name' => 'Soft', 'shadow' => array( 'y' => '4px', 'blur' => '12px', 'color' => 'rgba(0,0,0,0.15)' ) ) ),
		);
	}

	public function test_empty_by_default(): void {
		$this->assertSame(
			array(
				'tokens'   => array( 'colors' => array(), 'gradients' => array(), 'fontSizes' => array(), 'spacing' => array(), 'shadows' => array() ),
				'revision' => 0,
			),
			Tokens::get()
		);
	}

	public function test_validate_normalizes_values(): void {
		$result = Tokens::validate( $this->valid() );
		$this->assertSame( array(), $result['errors'] );
		$this->assertSame( array( 'slug' => 'primary', 'name' => 'Primary', 'color' => '#1e40af' ), $result['tokens']['colors'][0] );
		$this->assertSame( 'linear-gradient(135deg, #f97316 0%, #db2777 100%)', $result['tokens']['gradients'][0]['gradient'] );
		$this->assertSame( array( 'min' => '1.5rem', 'max' => '2rem' ), $result['tokens']['fontSizes'][0]['fluid'] );
		$this->assertSame( array( 'x' => '0', 'y' => '4px', 'blur' => '12px', 'spread' => '0', 'color' => 'rgba(0,0,0,0.15)', 'inset' => false ), $result['tokens']['shadows'][0]['shadow'] );
	}

	public function test_validate_reports_errors_by_field(): void {
		$input                           = $this->valid();
		$input['colors'][]               = array( 'slug' => 'primary', 'name' => '', 'color' => 'red' );
		$input['spacing'][0]['size']     = '-4px';
		$input['shadows'][0]['shadow']   = array( 'x' => '1px' );
		$input['gradients'][0]['slug']   = 'Bad Slug';
		$input['fontSizes'][0]['fluid']  = array( 'min' => '1rem' );
		$errors                          = Tokens::validate( $input )['errors'];

		$this->assertSame(
			array( 'colors[1].slug', 'colors[1].name', 'colors[1].color', 'gradients[0].slug', 'fontSizes[0].fluid', 'spacing[0].size', 'shadows[0].shadow' ),
			array_keys( $errors )
		);
	}

	public function test_validate_rejects_too_many_tokens_and_unknown_shapes(): void {
		$colors = array();
		for ( $i = 0; $i <= Tokens::LIMIT; $i++ ) {
			$colors[] = array( 'slug' => 'c' . $i, 'name' => 'C' . $i, 'color' => '#000' );
		}
		$this->assertArrayHasKey( 'colors', Tokens::validate( array( 'colors' => $colors ) )['errors'] );
		$this->assertArrayHasKey( 'spacing', Tokens::validate( array( 'spacing' => 'broken' ) )['errors'] );
		$this->assertArrayHasKey( 'colors[0]', Tokens::validate( array( 'colors' => array( 'broken' ) ) )['errors'] );
	}

	public function test_save_increments_revision_and_checks_conflicts(): void {
		$first = Tokens::save( $this->valid(), 0 );
		$this->assertSame( 1, $first['revision'] );
		$again = Tokens::save( $this->valid(), 1 );
		$this->assertSame( 2, $again['revision'] );

		$conflict = Tokens::save( $this->valid(), 1 );
		$this->assertWPError( $conflict );
		$this->assertSame( 'webora_tokens_conflict', $conflict->get_error_code() );
		$this->assertSame( 409, $conflict->get_error_data()['status'] );

		$invalid = Tokens::save( array( 'colors' => array( array( 'slug' => 'x', 'name' => 'X', 'color' => 'red' ) ) ), 2 );
		$this->assertSame( 'webora_invalid_tokens', $invalid->get_error_code() );
		$this->assertSame( array( 'colors[0].color' => 'Invalid value' ), $invalid->get_error_data()['errors'] );
		$this->assertSame( 2, Tokens::get()['revision'] );
	}

	public function test_to_theme_json_prefixes_slugs(): void {
		$presets = Tokens::to_theme_json( Tokens::validate( $this->valid() )['tokens'] );
		$this->assertSame( array( array( 'slug' => 'webora-primary', 'name' => 'Primary', 'color' => '#1e40af' ) ), $presets['color.palette'] );
		$this->assertSame( array( array( 'slug' => 'webora-xl', 'name' => 'XL', 'size' => '2rem', 'fluid' => array( 'min' => '1.5rem', 'max' => '2rem' ) ) ), $presets['typography.fontSizes'] );
		$this->assertSame( array( array( 'slug' => 'webora-soft', 'name' => 'Soft', 'shadow' => '0 4px 12px 0 rgba(0,0,0,0.15)' ) ), $presets['shadow.presets'] );
		$this->assertSame( array( 'slug' => 'webora-40', 'name' => '40', 'size' => '1.5rem' ), $presets['spacing.spacingSizes'][0] );
	}

	public function test_name_length_counts_characters_not_bytes(): void {
		$valid   = array( array( 'slug' => 'ru', 'name' => str_repeat( 'Ж', 60 ), 'color' => '#000' ) );
		$invalid = array( array( 'slug' => 'ru', 'name' => str_repeat( 'Ж', 101 ), 'color' => '#000' ) );
		$this->assertSame( array(), Tokens::validate( array( 'colors' => $valid ) )['errors'] );
		$this->assertArrayHasKey( 'colors[0].name', Tokens::validate( array( 'colors' => $invalid ) )['errors'] );
	}
}
