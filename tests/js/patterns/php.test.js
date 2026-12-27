/**
 * Internal dependencies
 */
import {
	ASSET_URL,
	blocksOf,
	toHtml,
	toManifest,
	toPhp,
} from '../../../src/patterns/php';

const PATTERN = { slug: 'demo', title: 'Demo' };

describe( 'pattern files', () => {
	it( 'turns markers into escaped PHP calls and back', () => {
		const markup =
			'<!-- wp:webora/image {"wbStyle":{"values":{"backgroundImage":{"desktop":{"url":"[[asset:hero.svg]]"}}}}} --><figure><img src="[[asset:hero.svg]]" alt="[[a:It\'s a logo]]"/></figure><!-- /wp:webora/image --><p>[[t:Back\\slash]]</p>';
		const php = toPhp( markup, PATTERN );

		expect( php ).toMatch(
			/^<\?php\n\/\*\*\n \* Pattern "Demo" \(webora-blocks\/demo\)\./
		);
		expect( php ).toContain(
			'"url":"<?php echo esc_url( \\Webora\\Blocks\\Patterns\\Library::asset( \'hero.svg\' ) ); ?>"'
		);
		expect( php ).toContain(
			"alt=\"<?php esc_attr_e( 'It\\'s a logo', 'webora-blocks' ); ?>\""
		);
		expect( php ).toContain(
			"<p><?php esc_html_e( 'Back\\\\slash', 'webora-blocks' ); ?></p>"
		);
		expect( toHtml( php ) ).toBe(
			markup
				.replace( /\[\[asset:hero\.svg\]\]/g, `${ ASSET_URL }hero.svg` )
				.replace( "[[a:It's a logo]]", "It's a logo" )
				.replace( '[[t:Back\\slash]]', 'Back\\slash' ) + '\n'
		);
	} );

	it( 'rejects translated text in block attributes and unsafe characters', () => {
		expect( () =>
			toPhp(
				'<!-- wp:webora/container {"linkLabel":"[[t:Read]]"} /-->',
				PATTERN
			)
		).toThrow( 'translated text in block attributes' );
		expect( () => toPhp( '<p>[[t:Tom & Jerry]]</p>', PATTERN ) ).toThrow(
			'must not contain'
		);
		expect( () => toPhp( '<p>[[x:oops]]</p>', PATTERN ) ).toThrow(
			'unknown marker'
		);
	} );

	it( 'puts attribute text into block comments through Library::json_text()', () => {
		const markup =
			'<!-- wp:webora/tab {"title":"[[j:It\'s yearly]]"} --><div class="wp-block-webora-tab"></div><!-- /wp:webora/tab -->';
		const php = toPhp( markup, PATTERN );
		expect( php ).toContain(
			"{\"title\":\"<?php echo wp_kses_post( \\Webora\\Blocks\\Patterns\\Library::json_text( __( 'It\\'s yearly', 'webora-blocks' ) ) ); ?>\"}"
		);
		expect( toHtml( php ) ).toBe(
			markup.replace( "[[j:It's yearly]]", "It's yearly" ) + '\n'
		);
		expect( () => toPhp( '<p>[[j:Tab]]</p>', PATTERN ) ).toThrow(
			'attribute text outside block attributes'
		);
		expect( () =>
			toPhp( '<!-- wp:webora/tab {"title":"[[j:A\\\\B]]"} /-->', PATTERN )
		).toThrow( 'must not contain' );
	} );

	it( 'lists blocks of a tree and writes an aligned manifest', () => {
		const blocks = () => [
			[ 'webora/container', {}, [ [ 'webora/text', {} ], false ] ],
			null,
			[ 'webora/button', {} ],
		];
		expect( blocksOf( blocks() ) ).toEqual( [
			'webora/button',
			'webora/container',
			'webora/text',
		] );
		const manifest = toManifest( [
			{
				slug: 'page-demo',
				title: 'Demo page',
				categories: [ 'webora-pages' ],
				keywords: [ 'home' ],
				postTypes: [ 'page' ],
				blockTypes: [ 'core/post-content' ],
				blocks,
			},
		] );
		expect( manifest ).toContain(
			"return array(\n\t'page-demo' => array(\n"
		);
		expect( manifest ).toContain(
			"\t\t'title'         => __( 'Demo page', 'webora-blocks' ),\n"
		);
		expect( manifest ).toContain(
			"\t\t'keywords'      => array( __( 'home', 'webora-blocks' ) ),\n"
		);
		expect( manifest ).toContain( "\t\t'viewportWidth' => 1400,\n" );
		expect( manifest ).toContain(
			"\t\t'blocks'        => array( 'webora/button', 'webora/container', 'webora/text' ),\n"
		);
		expect( manifest ).toContain(
			"\t\t'blockTypes'    => array( 'core/post-content' ),\n"
		);
	} );
} );
