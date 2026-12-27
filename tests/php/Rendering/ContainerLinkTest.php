<?php

use Webora\Blocks\Rendering\ContainerLink;

class ContainerLinkTest extends WP_UnitTestCase {

	const CARD = '<div class="wp-block-webora-container"><h3>Card <em>title</em> &amp; more</h3><p>Text</p></div>';

	public function test_adds_a_stretched_link_as_the_last_child(): void {
		$this->assertSame(
			'<div class="wp-block-webora-container wb-has-link"><h3>Card <em>title</em> &amp; more</h3><p>Text</p>'
			. '<a class="wb-container__link" href="https://example.com/a?b=1&#038;c=2"><span class="screen-reader-text">Card title &amp; more</span></a></div>',
			ContainerLink::decorate( self::CARD, array( 'url' => 'https://example.com/a?b=1&c=2' ) )
		);
	}

	/**
	 * @dataProvider data_unchanged
	 */
	public function test_unsafe_or_empty_url_leaves_markup_unchanged( array $attributes ): void {
		$this->assertSame( self::CARD, ContainerLink::decorate( self::CARD, $attributes ) );
	}

	public static function data_unchanged(): array {
		return array(
			'no url'     => array( array() ),
			'empty'      => array( array( 'url' => '  ' ) ),
			'javascript' => array( array( 'url' => 'javascript:alert(1)' ) ),
			'data'       => array( array( 'url' => 'data:text/html,x' ) ),
			'not string' => array( array( 'url' => array( 'https://example.com' ) ) ),
		);
	}

	public function test_accessible_name_falls_back(): void {
		$label = ContainerLink::decorate( self::CARD, array( 'url' => '/a', 'linkLabel' => ' Read <b>post</b> ' ) );
		$this->assertStringContainsString( '<span class="screen-reader-text">Read post</span>', $label );

		$address = ContainerLink::decorate( '<div class="wp-block-webora-container"><p>x</p></div>', array( 'url' => 'https://example.com/path' ) );
		$this->assertStringContainsString( '<span class="screen-reader-text">example.com/path</span>', $address );

		$long = ContainerLink::decorate( '<div class="wp-block-webora-container"><h2>' . str_repeat( 'a', 200 ) . '</h2></div>', array( 'url' => '/a' ) );
		$this->assertStringContainsString( '<span class="screen-reader-text">' . str_repeat( 'a', ContainerLink::LABEL_LENGTH ) . '</span>', $long );
	}

	public function test_target_and_rel(): void {
		$html = ContainerLink::decorate(
			self::CARD,
			array(
				'url'        => 'https://example.com',
				'linkTarget' => '_blank',
				'rel'        => 'NOFOLLOW sponsored onload=x noopener',
			)
		);
		$this->assertStringContainsString( 'target="_blank" rel="nofollow sponsored noopener noreferrer"', $html );

		$plain = ContainerLink::decorate( self::CARD, array( 'url' => '/a', 'linkTarget' => 'top', 'rel' => 'onclick' ) );
		$this->assertStringNotContainsString( 'target=', $plain );
		$this->assertStringNotContainsString( 'rel=', $plain );
	}

	public function test_root_tag_follows_tag_name(): void {
		$section = ContainerLink::decorate( '<section class="wp-block-webora-container"><p>x</p></section>', array( 'url' => '/a', 'tagName' => 'section' ) );
		$this->assertMatchesRegularExpression( '#<a class="wb-container__link"[^>]*>.*</a></section>$#', $section );

		$fallback = ContainerLink::decorate( '<div class="wp-block-webora-container"><p>x</p></div>', array( 'url' => '/a', 'tagName' => 'script' ) );
		$this->assertStringContainsString( 'wb-container__link', $fallback );

		$mismatch = '<section class="wp-block-webora-container"><p>x</p></section>';
		$this->assertSame( $mismatch, ContainerLink::decorate( $mismatch, array( 'url' => '/a' ) ) );
	}

	public function test_nested_containers_get_their_own_links(): void {
		$html = do_blocks(
			'<!-- wp:webora/container {"url":"https://outer.test"} --><div class="wp-block-webora-container">'
			. '<!-- wp:webora/container {"url":"https://inner.test","linkLabel":"Inner"} --><div class="wp-block-webora-container"><p>In</p></div><!-- /wp:webora/container -->'
			. '</div><!-- /wp:webora/container -->'
		);
		$this->assertSame( 2, substr_count( $html, 'class="wb-container__link"' ) );
		$this->assertMatchesRegularExpression(
			'#href="https://inner.test"><span class="screen-reader-text">Inner</span></a></div><a class="wb-container__link" href="https://outer.test">#',
			$html
		);
		$this->assertDoesNotMatchRegularExpression( '#<a\b(?:(?!</a>).)*<a\b#s', $html, 'No link inside a link.' );
	}
}
