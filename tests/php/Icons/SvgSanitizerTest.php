<?php

use Webora\Blocks\Icons\SvgSanitizer;

class SvgSanitizerTest extends WP_UnitTestCase {

	private function svg( string $inner, string $root = 'viewBox="0 0 32 32"' ): string {
		return '<svg xmlns="http://www.w3.org/2000/svg" ' . $root . '>' . $inner . '</svg>';
	}

	public function test_keeps_shapes_and_paints_with_current_color(): void {
		$icon = SvgSanitizer::sanitize( $this->svg( '<path d="M0 0L10 10z" fill="#ff0000"/><circle cx="5" cy="5px" r="2" fill="none" stroke="red"/>' ) );
		$this->assertSame(
			array(
				'viewBox' => '0 0 32 32',
				'mode'    => 'fill',
				'nodes'   => array(
					array(
						'path',
						array(
							'd'    => 'M0 0L10 10z',
							'fill' => 'currentColor',
						),
					),
					array(
						'circle',
						array(
							'cx'     => '5',
							'cy'     => '5',
							'r'      => '2',
							'fill'   => 'none',
							'stroke' => 'currentColor',
						),
					),
				),
			),
			$icon
		);
	}

	public function test_stroke_mode_keeps_the_line_style_of_the_root(): void {
		$icon = SvgSanitizer::sanitize( $this->svg( '<line x1="1" y1="1" x2="9" y2="9"/>', 'viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="bevel"' ) );
		$this->assertSame( 'stroke', $icon['mode'] );
		$this->assertSame(
			array(
				'width'    => '1.5',
				'linecap'  => 'round',
				'linejoin' => 'bevel',
			),
			$icon['stroke']
		);
	}

	public function test_view_box_from_width_and_height(): void {
		$this->assertSame( '0 0 48 20', SvgSanitizer::sanitize( $this->svg( '<rect width="4" height="4"/>', 'width="48px" height="20"' ) )['viewBox'] );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( $this->svg( '<rect width="4" height="4"/>', 'width="100%"' ) )->get_error_code() );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( $this->svg( '<rect width="4" height="4"/>', 'viewBox="0 0 0 10"' ) )->get_error_code() );
	}

	public function test_strips_active_content(): void {
		$icon = SvgSanitizer::sanitize(
			$this->svg(
				'<script>alert(1)</script><style>path{fill:red}</style>'
				. '<path d="M1 1h2" onclick="alert(1)" style="fill:red" id="a" class="b" data-x="1"/>'
				. '<use href="#a"/><use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#a"/>'
				. '<image href="https://example.com/x.png"/><text>Hi</text>'
				. '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>'
				. '<a href="javascript:alert(1)"><path d="M2 2h2"/></a>'
				. '<g><defs><path d="M3 3h3"/></defs><rect width="1" height="1"/></g>'
			)
		);
		$this->assertSame(
			array(
				array( 'path', array( 'd' => 'M1 1h2' ) ),
				array(
					'g',
					array(),
					array(
						array(
							'rect',
							array(
								'width'  => '1',
								'height' => '1',
							),
						),
					),
				),
			),
			$icon['nodes']
		);
		$this->assertStringNotContainsString( 'alert', wp_json_encode( $icon ) );
	}

	public function test_checks_attribute_values(): void {
		$icon = SvgSanitizer::sanitize(
			$this->svg(
				'<path d="M1 1&quot;/&gt;&lt;script&gt;" transform="url(#x)"/>'
				. '<path d="M1 1h1" transform="translate(2 3) rotate(45)" fill-rule="evenodd" opacity="0.5" stroke-width="900"/>'
			)
		);
		$this->assertSame(
			array(
				array( 'path', array() ),
				array(
					'path',
					array(
						'd'         => 'M1 1h1',
						'transform' => 'translate(2 3) rotate(45)',
						'fill-rule' => 'evenodd',
						'opacity'   => '0.5',
					),
				),
			),
			$icon['nodes']
		);
	}

	public function test_rejects_doctype_and_entities(): void {
		$xxe = '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>' . $this->svg( '<text>&x;</text><path d="M0 0h1"/>' );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( $xxe )->get_error_code() );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( '<!entity x "y">' . $this->svg( '<path d="M0 0h1"/>' ) )->get_error_code() );
		// The same file in UTF-16 hides the DOCTYPE from a text search.
		$utf16 = "\xFF\xFE" . mb_convert_encoding( str_replace( '<?xml version="1.0"?>', '<?xml version="1.0" encoding="UTF-16"?>', $xxe ), 'UTF-16LE', 'UTF-8' );
		$this->assertFalse( stripos( $utf16, '<!DOCTYPE' ) );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( $utf16 )->get_error_code() );
	}

	public function test_rejects_files_that_are_not_svg(): void {
		foreach ( array( '', 'hello', '<svg', '<html><body/></html>', '<svg xmlns="http://www.w3.org/1999/xhtml" viewBox="0 0 1 1"/>' ) as $file ) {
			$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize( $file )->get_error_code(), $file );
		}
	}

	public function test_empty_and_too_large_files(): void {
		$this->assertSame( 'webora_svg_empty', SvgSanitizer::sanitize( $this->svg( '<text>Hi</text><g></g>' ) )->get_error_code() );
		$this->assertSame( 'webora_svg_too_large', SvgSanitizer::sanitize( $this->svg( str_repeat( ' ', SvgSanitizer::MAX_BYTES ) ) )->get_error_code() );
		$this->assertSame( 'webora_svg_too_large', SvgSanitizer::sanitize( $this->svg( str_repeat( '<path d="M0 0h1"/>', SvgSanitizer::MAX_ELEMENTS + 1 ) ) )->get_error_code() );
		$this->assertSame( 400, SvgSanitizer::sanitize( '' )->get_error_data()['status'] );
	}

	public function test_groups_deeper_than_the_limit_are_dropped(): void {
		$depth = SvgSanitizer::MAX_DEPTH + 1;
		$svg   = $this->svg( '<g><path d="M2 2h1"/>' . str_repeat( '<g>', $depth ) . '<path d="M1 1h1"/>' . str_repeat( '</g>', $depth ) . '</g>' );
		$json  = wp_json_encode( SvgSanitizer::sanitize( $svg )['nodes'] );
		$this->assertStringContainsString( 'M2 2h1', $json );
		// The deep path is dropped, and the groups left empty with it.
		$this->assertStringNotContainsString( 'M1 1h1', $json );
		$this->assertSame( 1, substr_count( $json, '"g"' ) );
	}

	public function test_value(): void {
		$this->assertSame( 'currentColor', SvgSanitizer::value( 'fill', 'url(#gradient)' ) );
		$this->assertSame( 'none', SvgSanitizer::value( 'stroke', ' none ' ) );
		$this->assertSame( '12', SvgSanitizer::value( 'width', '12px' ) );
		$this->assertNull( SvgSanitizer::value( 'width', '12em' ) );
		$this->assertNull( SvgSanitizer::value( 'href', '#a' ) );
		$this->assertNull( SvgSanitizer::value( 'd', array( 'M0 0' ) ) );
		$this->assertNull( SvgSanitizer::value( 'stroke-linecap', 'pointy' ) );
	}

	public function test_icon_data_follows_the_rules_of_files(): void {
		$icon = SvgSanitizer::sanitize( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0,0 24 24" fill="none" stroke="#000" stroke-width="3"><g transform="rotate(5)"><path d="M0 0h1"/></g></svg>' );
		$this->assertSame( $icon, SvgSanitizer::sanitize_data( $icon ) );

		$deep = array( array( 'path', array( 'd' => 'M0 0' ) ) );
		for ( $i = 0; $i < SvgSanitizer::MAX_DEPTH; $i++ ) {
			$deep = array( array( 'g', array(), $deep ) );
		}
		$this->assertSame( 'webora_svg_empty', SvgSanitizer::sanitize_data( array( 'nodes' => $deep ) + $icon )->get_error_code() );
		$many = array_fill( 0, SvgSanitizer::MAX_ELEMENTS + 1, array( 'path', array( 'd' => 'M0 0' ) ) );
		$this->assertSame( 'webora_svg_too_large', SvgSanitizer::sanitize_data( array( 'nodes' => $many ) + $icon )->get_error_code() );
		$long = array( array( 'path', array( 'd' => str_repeat( 'M0 0', SvgSanitizer::MAX_DATA ) ) ) );
		$this->assertSame( 'webora_svg_too_large', SvgSanitizer::sanitize_data( array( 'nodes' => $long ) + $icon )->get_error_code() );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize_data( array( 'mode' => 'x' ) + $icon )->get_error_code() );
		$this->assertSame( 'webora_svg_invalid', SvgSanitizer::sanitize_data( 'x' )->get_error_code() );
	}
}
