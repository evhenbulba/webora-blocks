<?php

use Webora\Blocks\Icons\Icons;

class IconsTest extends WP_UnitTestCase {

	private $fixture;

	public function set_up(): void {
		parent::set_up();
		Icons::reset();
		$this->fixture = \Webora\Blocks\PLUGIN_DIR . '/icons/svg/wb-test-unsafe.icon.json';
		file_put_contents(
			$this->fixture,
			wp_json_encode(
				array(
					array( 'script', array( 'src' => 'x' ) ),
					array( 'path', array( 'd' => 'M0 0"/><script>', 'onload' => 'x', 'fill' => 'red' ) ),
					array( 'circle', array( 'cx' => '12', 'fill' => 'currentColor' ) ),
				)
			)
		);
	}

	public function tear_down(): void {
		unlink( $this->fixture );
		Icons::reset();
		parent::tear_down();
	}

	public function test_renders_a_decorative_icon(): void {
		$svg = Icons::svg( 'arrow-right' );
		$this->assertStringStartsWith( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"', $svg );
		$this->assertStringContainsString( '<path d="M5 12h14"/>', $svg );
		$this->assertStringContainsString( 'aria-hidden="true" focusable="false"', $svg );
	}

	public function test_labelled_icon_is_an_image(): void {
		$svg = Icons::svg( 'arrow-right', 'Go "now"' );
		$this->assertStringContainsString( 'role="img" aria-label="Go &quot;now&quot;"', $svg );
		$this->assertStringNotContainsString( 'aria-hidden', $svg );
	}

	public function test_rejects_unknown_and_unsafe_names(): void {
		$this->assertSame( '', Icons::svg( 'no-such-icon' ) );
		$this->assertSame( '', Icons::svg( '../schema/style-schema' ) );
		$this->assertSame( '', Icons::svg( 'Arrow-Right' ) );
		$this->assertSame( '', Icons::svg( "arrow-right\n" ) );
	}

	public function test_keeps_only_allowed_tags_and_attributes(): void {
		$svg = Icons::svg( 'wb-test-unsafe' );
		$this->assertStringNotContainsString( 'script', str_replace( '&lt;script&gt;', '', $svg ) );
		$this->assertStringContainsString( '<path d="M0 0&quot;/&gt;&lt;script&gt;"/>', $svg );
		$this->assertStringNotContainsString( 'onload', $svg );
		$this->assertStringNotContainsString( 'fill="red"', $svg );
		$this->assertStringContainsString( '<circle cx="12" fill="currentColor"/>', $svg );
	}
}
