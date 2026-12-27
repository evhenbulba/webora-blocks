/**
 * External dependencies
 */
import fs from 'fs';
import path from 'path';

/**
 * Internal dependencies
 */
import { registerWeboraBlocks } from './blocks';
import { CATEGORIES, PATTERNS } from '../../../src/patterns';
import { ILLUSTRATIONS } from '../../../src/patterns/illustrations';
import { markup, toManifest, toPhp } from '../../../src/patterns/php';

const ROOT = path.resolve( __dirname, '../../..' );
// `npm run build:patterns` runs this file with WEBORA_WRITE_PATTERNS=1.
const WRITE = process.env.WEBORA_WRITE_PATTERNS === '1';
const DIRS = [ 'patterns', 'assets/patterns' ];

const expected = () => {
	const files = { 'patterns/manifest.php': toManifest( PATTERNS ) };
	PATTERNS.forEach( ( pattern ) => {
		files[ `patterns/${ pattern.slug }.php` ] = toPhp(
			markup( pattern ),
			pattern
		);
	} );
	Object.entries( ILLUSTRATIONS ).forEach( ( [ name, svg ] ) => {
		files[ `assets/patterns/${ name }` ] = svg;
	} );
	return files;
};

const existing = () =>
	DIRS.flatMap( ( dir ) =>
		fs.existsSync( path.join( ROOT, dir ) )
			? fs
					.readdirSync( path.join( ROOT, dir ) )
					.map( ( name ) => `${ dir }/${ name }` )
			: []
	);

// Git may check files out with CRLF on Windows.
const read = ( file ) =>
	fs.readFileSync( path.join( ROOT, file ), 'utf8' ).replace( /\r\n/g, '\n' );

describe( 'generated patterns', () => {
	beforeAll( registerWeboraBlocks );

	it( 'match src/patterns (run `npm run build:patterns` after changes)', () => {
		const files = expected();
		if ( WRITE ) {
			existing()
				.filter( ( file ) => ! files[ file ] )
				.forEach( ( file ) =>
					fs.unlinkSync( path.join( ROOT, file ) )
				);
			Object.entries( files ).forEach( ( [ file, content ] ) => {
				fs.mkdirSync( path.dirname( path.join( ROOT, file ) ), {
					recursive: true,
				} );
				fs.writeFileSync( path.join( ROOT, file ), content );
			} );
		}
		expect( existing().sort() ).toEqual( Object.keys( files ).sort() );
		Object.entries( files ).forEach( ( [ file, content ] ) =>
			expect( [ file, read( file ) ] ).toEqual( [ file, content ] )
		);
	} );

	it( 'gives every pattern a unique slug, a Webora category and keywords', () => {
		const slugs = PATTERNS.map( ( { slug } ) => slug );
		expect( new Set( slugs ).size ).toBe( slugs.length );
		PATTERNS.forEach( ( pattern ) => {
			expect( pattern.slug ).toMatch( /^[a-z0-9-]+$/ );
			expect( pattern.categories.length ).toBeGreaterThan( 0 );
			pattern.categories.forEach( ( category ) =>
				expect( CATEGORIES ).toContain( category )
			);
			expect( pattern.keywords.length ).toBeGreaterThan( 0 );
			const isPage = pattern.categories.includes( 'webora-pages' );
			expect( [
				pattern.slug,
				pattern.postTypes,
				pattern.blockTypes,
			] ).toEqual(
				isPage
					? [ pattern.slug, [ 'page' ], [ 'core/post-content' ] ]
					: [ pattern.slug, undefined, undefined ]
			);
		} );
	} );

	it( 'keeps the illustrations small', () => {
		const bytes = Object.values( ILLUSTRATIONS ).reduce(
			( sum, svg ) => sum + Buffer.byteLength( svg ),
			0
		);
		expect( bytes ).toBeLessThanOrEqual( 40960 );
	} );
} );
