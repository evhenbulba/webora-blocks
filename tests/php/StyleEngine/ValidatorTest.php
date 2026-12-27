<?php

use Webora\Blocks\StyleEngine\Validator;

class ValidatorTest extends WP_UnitTestCase {

	/**
	 * @dataProvider data_lengths
	 */
	public function test_length( $input, array $prop, $expected ): void {
		$this->assertSame( $expected, Validator::length( $input, $prop ) );
	}

	public static function data_lengths(): array {
		return array(
			'px'                   => array( '32px', array(), '32px' ),
			'uppercase unit'       => array( '2REM', array(), '2rem' ),
			'decimal'              => array( '.5em', array(), '.5em' ),
			'zero'                 => array( '0', array(), '0' ),
			'zero number'          => array( 0, array(), '0' ),
			'missing unit'         => array( '12', array(), null ),
			'unknown unit'         => array( '12pt', array(), null ),
			'negative not allowed' => array( '-4px', array(), null ),
			'negative allowed'     => array( '-4px', array( 'negative' => true ), '-4px' ),
			'keyword'              => array( 'auto', array( 'keywords' => array( 'auto' ) ), 'auto' ),
			'keyword not allowed'  => array( 'auto', array(), null ),
			'token'                => array( 'var:preset|spacing|40', array( 'tokens' => array( 'spacing' ) ), 'var(--wp--preset--spacing--40)' ),
			'token wrong type'     => array( 'var:preset|color|red', array( 'tokens' => array( 'spacing' ) ), null ),
			'injection'            => array( '10px;color:red', array(), null ),
			'calc'                 => array( 'calc(1px + 2px)', array(), null ),
			'too large'            => array( '20000px', array(), null ),
			'array'                => array( array( '1px' ), array(), null ),
		);
	}

	/**
	 * @dataProvider data_colors
	 */
	public function test_color( $input, $expected ): void {
		$this->assertSame( $expected, Validator::color( $input ) );
	}

	public static function data_colors(): array {
		return array(
			'hex6'          => array( '#FFAA00', '#ffaa00' ),
			'hex3'          => array( '#fff', '#fff' ),
			'hex8'          => array( '#11223344', '#11223344' ),
			'hex5'          => array( '#12345', null ),
			'rgba'          => array( 'rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0.5)' ),
			'hsl deg'       => array( 'hsl(120deg 50% 50% / 0.5)', 'hsl(120deg 50% 50% / 0.5)' ),
			'transparent'   => array( 'transparent', 'transparent' ),
			'currentColor'  => array( 'currentColor', 'currentcolor' ),
			'token'         => array( 'var:preset|color|primary', 'var(--wp--preset--color--primary)' ),
			'named'         => array( 'red', null ),
			'url injection' => array( 'rgb(0,0,0);background:url(x)', null ),
			'letters in fn' => array( 'rgb(alert)', null ),
		);
	}

	public function test_enum_requires_exact_match(): void {
		$this->assertSame( 'flex', Validator::enum( 'flex', array( 'block', 'flex' ) ) );
		$this->assertNull( Validator::enum( 'FLEX', array( 'block', 'flex' ) ) );
		$this->assertNull( Validator::enum( 1, array( 'block', 'flex' ) ) );
	}

	public function test_number(): void {
		$prop = array( 'min' => 0, 'max' => 1 );
		$this->assertSame( '0.5', Validator::number( 0.5, $prop ) );
		$this->assertSame( '1', Validator::number( '1', $prop ) );
		$this->assertSame( '0.333', Validator::number( 0.33333, $prop ) );
		$this->assertNull( Validator::number( 2, $prop ) );
		$this->assertNull( Validator::number( '1e0', $prop ) );
		$this->assertNull( Validator::number( true, $prop ) );
		$this->assertNull( Validator::number( 1.5, array( 'min' => 0, 'max' => 5, 'integer' => true ) ) );
		$this->assertSame( '-2', Validator::number( -2, array( 'min' => -99, 'max' => 99, 'integer' => true ) ) );
	}

	public function test_span(): void {
		$this->assertSame( 'span 3', Validator::span( 3 ) );
		$this->assertSame( 'span 3', Validator::span( '3' ) );
		$this->assertSame( 'auto', Validator::span( 'auto' ) );
		$this->assertSame( '1 / -1', Validator::span( 'full' ) );
		$this->assertNull( Validator::span( 13 ) );
		$this->assertNull( Validator::span( 0 ) );
	}

	/**
	 * @dataProvider data_grid_tracks
	 */
	public function test_grid_tracks( $input, $expected ): void {
		$this->assertSame( $expected, Validator::grid_tracks( $input ) );
	}

	public static function data_grid_tracks(): array {
		return array(
			'repeat normalized'  => array( 'repeat(3,1fr)', 'repeat(3, 1fr)' ),
			'mixed'              => array( '200px  1fr auto', '200px 1fr auto' ),
			'minmax'             => array( 'repeat(auto-fill, minmax(200px, 1fr))', 'repeat(auto-fill, minmax(200px, 1fr))' ),
			'keywords'           => array( 'min-content max-content', 'min-content max-content' ),
			'nested repeat'      => array( 'repeat(2, repeat(2, 1fr))', null ),
			'repeat zero'        => array( 'repeat(0, 1fr)', null ),
			'bare parenthesis'   => array( '(1fr', null ),
			'unclosed'           => array( 'repeat(3, 1fr', null ),
			'too many tracks'    => array( str_repeat( '1fr ', 13 ), null ),
			'unknown function'   => array( 'fit-content(100px)', null ),
			'expression'         => array( '1fr expression(alert(1))', null ),
		);
	}

	/**
	 * @dataProvider data_gradients
	 */
	public function test_gradient( $input, $expected ): void {
		$this->assertSame( $expected, Validator::gradient( $input ) );
	}

	public static function data_gradients(): array {
		return array(
			'linear deg'      => array( 'linear-gradient(135deg,#000 0%,  #FF0000 100%)', 'linear-gradient(135deg, #000 0%, #ff0000 100%)' ),
			'linear to'       => array( 'linear-gradient(to  right, rgba(0,0,0,1), #fff)', 'linear-gradient(to right, rgba(0,0,0,1), #fff)' ),
			'radial'          => array( 'radial-gradient(circle, #000, #fff 50%)', 'radial-gradient(circle, #000, #fff 50%)' ),
			'token'           => array( 'var:preset|gradient|sunset', 'var(--wp--preset--gradient--sunset)' ),
			'single stop'     => array( 'linear-gradient(90deg, #000)', null ),
			'named color'     => array( 'linear-gradient(red, blue)', null ),
			'url'             => array( 'linear-gradient(#000, #fff), url(x)', null ),
			'unbalanced'      => array( 'linear-gradient(#000, #fff))', null ),
			'conic'           => array( 'conic-gradient(#000, #fff)', null ),
		);
	}

	public function test_image(): void {
		$this->assertSame( 'url("https://example.com/a.jpg")', Validator::image( array( 'id' => 5, 'url' => 'https://example.com/a.jpg' ) ) );
		$this->assertNull( Validator::image( array( 'url' => 'javascript:alert(1)' ) ) );
		$this->assertNull( Validator::image( array( 'url' => 'https://example.com/a.jpg")' ) ) );
		$this->assertNull( Validator::image( array( 'url' => 'https://example.com/a b.jpg' ) ) );
		$this->assertNull( Validator::image( 'https://example.com/a.jpg' ) );
	}

	public function test_border_keeps_only_valid_parts(): void {
		$this->assertSame(
			array( 'width' => '2px', 'style' => 'solid', 'color' => '#000' ),
			Validator::border( array( 'width' => '2px', 'style' => 'solid', 'color' => '#000' ) )
		);
		$this->assertSame( array( 'style' => 'dashed' ), Validator::border( array( 'width' => '2', 'style' => 'dashed' ) ) );
		$this->assertNull( Validator::border( array( 'width' => 'x' ) ) );
	}

	public function test_preset(): void {
		$this->assertSame( 'var(--wp--preset--shadow--natural)', Validator::preset( 'var:preset|shadow|natural', array( 'shadow' ) ) );
		$this->assertNull( Validator::preset( 'var:preset|shadow|Bad_Slug', array( 'shadow' ) ) );
		$this->assertNull( Validator::preset( '0 0 4px #000', array( 'shadow' ) ) );
	}

	public function test_validate_dispatches_by_type(): void {
		$this->assertSame( 'grid', Validator::validate( array( 'type' => 'enum', 'values' => array( 'grid' ) ), 'grid' ) );
		$this->assertNull( Validator::validate( array( 'type' => 'unknown' ), 'grid' ) );
	}

	public function test_transform_fills_the_missing_translate_axis(): void {
		$this->assertSame( 'translate(0, -4px)', Validator::transform( array( 'translateY' => '-4px' ) ) );
		$this->assertSame( 'scale(0)', Validator::transform( array( 'scale' => 0 ) ) );
		$this->assertNull( Validator::transform( array() ) );
		$this->assertNull( Validator::transform( 'scale(2)' ) );
	}

	public function test_filter_and_transition(): void {
		$this->assertSame( 'brightness(120%) saturate(0%)', Validator::filter( array( 'saturate' => 0, 'brightness' => '120' ) ) );
		$this->assertSame( 'color 0ms, background-color 0ms, border-color 0ms, box-shadow 0ms, transform 0ms, filter 0ms, opacity 0ms', Validator::transition( 0 ) );
		$this->assertNull( Validator::transition( 1.5 ) );
	}

	public function test_ratio(): void {
		$this->assertSame( '4/3', Validator::ratio( ' 4 / 3 ' ) );
		$this->assertSame( 'auto', Validator::ratio( 'auto' ) );
		$this->assertNull( Validator::ratio( '0/1' ) );
		$this->assertNull( Validator::ratio( '1.5/1' ) );
	}
}
