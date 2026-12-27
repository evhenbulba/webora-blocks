<?php

use Webora\Blocks\Rendering\FaqSchema;

class FaqSchemaTest extends WP_UnitTestCase {

	public function tear_down(): void {
		FaqSchema::reset();
		remove_all_filters( 'webora_blocks_faq_schema' );
		parent::tear_down();
	}

	private function printed(): string {
		ob_start();
		FaqSchema::print();
		return (string) ob_get_clean();
	}

	private function visit_post(): void {
		$this->go_to( get_permalink( self::factory()->post->create() ) );
	}

	public function test_prints_one_faq_page_for_all_accordions(): void {
		$this->visit_post();
		FaqSchema::add( 'One?', '<p>1</p>' );
		FaqSchema::add( 'Two?', '<p>2</p>' );
		$html = $this->printed();
		$this->assertSame( 1, substr_count( $html, '<script type="application/ld+json"' ) );
		$data = json_decode( (string) preg_replace( '#^\s*<script[^>]*>|</script>\s*$#', '', $html ), true );
		$this->assertSame( 'https://schema.org', $data['@context'] );
		$this->assertSame( 'FAQPage', $data['@type'] );
		$this->assertSame( array( 'One?', 'Two?' ), wp_list_pluck( $data['mainEntity'], 'name' ) );
	}

	public function test_skips_empty_pairs_and_unsafe_markup(): void {
		FaqSchema::add( '', '<p>A</p>' );
		FaqSchema::add( 'Q', '<p> </p>' );
		$this->assertNull( FaqSchema::data() );

		FaqSchema::add( 'Q', '<p onclick="x()">A <a href="https://example.com" target="_blank">link</a><img src="x.png"/><script>alert(1)</script><style>p{color:red}</style></p>' );
		$this->assertSame( '<p>A <a href="https://example.com">link</a></p>', FaqSchema::data()['mainEntity'][0]['acceptedAnswer']['text'] );
	}

	public function test_faq_script_escapes_closing_tags(): void {
		$this->visit_post();
		FaqSchema::add( 'Q', '<p>A</p>' );
		// A filter (an SEO plugin) may put raw markup back into the data.
		add_filter(
			'webora_blocks_faq_schema',
			static function ( $data ) {
				$data['mainEntity'][0]['name'] = '</script><script>alert(1)</script>';
				return $data;
			}
		);
		$html = $this->printed();
		$this->assertSame( 1, substr_count( $html, '</script>' ) );
		$this->assertStringContainsString( '</script>', $html );
	}

	public function test_prints_nothing_without_items_or_outside_singular_pages(): void {
		$this->visit_post();
		$this->assertSame( '', $this->printed() );

		FaqSchema::add( 'Q', '<p>A</p>' );
		$this->go_to( home_url( '/' ) );
		$this->assertSame( '', $this->printed() );
	}

	public function test_filter_can_remove_the_data(): void {
		FaqSchema::add( 'Q', '<p>A</p>' );
		add_filter( 'webora_blocks_faq_schema', '__return_null' );
		$this->assertNull( FaqSchema::data() );
	}
}
