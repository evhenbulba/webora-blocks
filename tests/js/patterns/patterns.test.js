/**
 * External dependencies
 */
import fs from 'fs';
import path from 'path';

/**
 * WordPress dependencies
 */
import { parse } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import { registerWeboraBlocks } from './blocks';
import { PATTERNS } from '../../../src/patterns';
import { toHtml } from '../../../src/patterns/php';
import { getSchema, sanitize } from '../../../src/style-engine';

const ALLOWED = [
	'webora/accordion',
	'webora/accordion-item',
	'webora/button',
	'webora/container',
	'webora/gallery',
	'webora/heading',
	'webora/icon',
	'webora/image',
	'webora/loop',
	'webora/slide',
	'webora/slider',
	'webora/tab',
	'webora/tabs',
	'webora/text',
];

const schema = getSchema();

// prop.device(.side) of every stored value.
const paths = ( values = {} ) =>
	Object.entries( values ).flatMap( ( [ prop, devices ] ) =>
		Object.entries( devices ).flatMap( ( [ device, value ] ) =>
			schema.properties[ prop ]?.sides
				? Object.keys( value ).map(
						( side ) => `${ prop }.${ device }.${ side }`
					)
				: [ `${ prop }.${ device }` ]
		)
	);

// Values the style engine would skip: a typo or an invalid value in a pattern.
const dropped = ( style ) => {
	if ( ! style?.values ) {
		return [];
	}
	const kept = paths( sanitize( schema, style ).values );
	return paths( style.values ).filter( ( item ) => ! kept.includes( item ) );
};

const flatten = ( blocks ) =>
	blocks.flatMap( ( block ) => [ block, ...flatten( block.innerBlocks ) ] );

const load = ( slug ) =>
	toHtml(
		fs
			.readFileSync(
				path.resolve( __dirname, `../../../patterns/${ slug }.php` ),
				'utf8'
			)
			.replace( /\r\n/g, '\n' )
	);

describe( 'bundled patterns', () => {
	beforeAll( registerWeboraBlocks );

	describe.each( PATTERNS.map( ( pattern ) => [ pattern.slug, pattern ] ) )(
		'%s',
		( slug, pattern ) => {
			let html;
			let blocks;
			beforeAll( () => {
				html = load( slug );
				blocks = flatten( parse( html ) );
			} );

			it( 'contains only allowed PHP and opens without validation errors', () => {
				expect( html ).not.toContain( '<?php' );
				expect(
					blocks
						.filter( ( block ) => ! block.isValid )
						.map( ( block ) => block.name )
				).toEqual( [] );
			} );

			it( 'uses only Webora blocks and keeps every style value', () => {
				blocks.forEach( ( block ) => {
					expect( ALLOWED ).toContain( block.name );
					expect( [
						block.name,
						dropped( block.attributes.wbStyle ),
						...Object.values(
							block.attributes.wbStyle?.parts ?? {}
						).map( dropped ),
					] ).toEqual( [
						block.name,
						[],
						...Object.keys(
							block.attributes.wbStyle?.parts ?? {}
						).map( () => [] ),
					] );
				} );
			} );

			it( 'has one h1 only when it is a page', () => {
				const levels = blocks
					.filter( ( block ) => block.name === 'webora/heading' )
					.map( ( block ) => block.attributes.level );
				const isPage = Boolean( pattern.postTypes );
				expect(
					levels.filter( ( level ) => level === 1 )
				).toHaveLength( isPage ? 1 : 0 );
				// A page starts with its h1.
				expect( levels.indexOf( 1 ) ).toBe( isPage ? 0 : -1 );
			} );
		}
	);
} );
