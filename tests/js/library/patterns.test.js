/**
 * WordPress dependencies
 */
import { registerBlockType, unregisterBlockType } from '@wordpress/blocks';

/**
 * Internal dependencies
 */
import {
	MY_PATTERNS,
	filterPatterns,
	insertTarget,
	patternBlocks,
	userPatterns,
	weboraCategories,
	weboraPatterns,
} from '../../../src/library/patterns';

const PATTERNS = [
	{
		name: 'webora-blocks/hero-centered',
		title: 'Centered hero',
		categories: [ 'webora-hero' ],
		keywords: [ 'banner' ],
	},
	{
		name: 'webora-blocks/pricing-three',
		title: 'Pricing: three plans',
		categories: [ 'webora-pricing' ],
		keywords: [ 'plans' ],
	},
	{
		name: 'core/query-standard-posts',
		title: 'Standard',
		categories: [ 'query' ],
		keywords: [],
	},
];

describe( 'library patterns', () => {
	beforeAll( () => {
		registerBlockType( 'core/block', {
			apiVersion: 3,
			title: 'Pattern',
			category: 'reusable',
			attributes: { ref: { type: 'number' } },
			save: () => null,
		} );
		registerBlockType( 'test/text', {
			apiVersion: 3,
			title: 'Text',
			category: 'text',
			attributes: { content: { type: 'string' } },
			save: () => null,
		} );
	} );
	afterAll( () => {
		unregisterBlockType( 'core/block' );
		unregisterBlockType( 'test/text' );
	} );

	it( 'keeps only Webora patterns and categories', () => {
		expect(
			weboraPatterns( PATTERNS ).map( ( { name } ) => name )
		).toEqual( [
			'webora-blocks/hero-centered',
			'webora-blocks/pricing-three',
		] );
		expect(
			weboraCategories( [
				{ name: 'query' },
				{ name: 'webora-hero' },
				{ name: 'webora-pages' },
			] )
		).toEqual( [ { name: 'webora-hero' }, { name: 'webora-pages' } ] );
		expect( weboraPatterns( undefined ) ).toEqual( [] );
	} );

	it( 'filters by category, or by search across all categories', () => {
		expect(
			filterPatterns( PATTERNS, { category: 'webora-hero', search: '' } )
		).toEqual( [ PATTERNS[ 0 ] ] );
		expect(
			filterPatterns( PATTERNS, {
				category: 'webora-hero',
				search: ' PRICING ',
			} )
		).toEqual( [ PATTERNS[ 1 ] ] );
		expect(
			filterPatterns( PATTERNS, {
				category: 'webora-hero',
				search: 'plans',
			} )
		).toEqual( [ PATTERNS[ 1 ] ] );
	} );

	it( 'maps user patterns and inserts synced ones by reference', () => {
		const patterns = userPatterns( [
			{
				id: 7,
				title: { raw: 'Footer' },
				content: { raw: '<!-- wp:test/text /-->' },
				wp_pattern_sync_status: '',
			},
			{
				id: 8,
				title: { raw: 'Card' },
				content: { raw: '<!-- wp:test/text /-->' },
				wp_pattern_sync_status: 'unsynced',
			},
		] );
		expect(
			patterns.map( ( { title, categories, synced } ) => [
				title,
				categories,
				synced,
			] )
		).toEqual( [
			[ 'Footer', [ MY_PATTERNS ], true ],
			[ 'Card', [ MY_PATTERNS ], false ],
		] );
		expect(
			patternBlocks( patterns[ 0 ] ).map( ( { name, attributes } ) => [
				name,
				attributes.ref,
			] )
		).toEqual( [ [ 'core/block', 7 ] ] );
		expect(
			patternBlocks( patterns[ 1 ] ).map( ( { name } ) => name )
		).toEqual( [ 'test/text' ] );
	} );

	it( 'replaces an empty selected block, inserts after another one, appends otherwise', () => {
		const isEmpty = ( block ) => block.name === 'core/paragraph';
		expect(
			insertTarget(
				{ clientId: 'a', name: 'core/paragraph' },
				'',
				0,
				isEmpty
			)
		).toEqual( { type: 'replace', clientId: 'a' } );
		expect(
			insertTarget(
				{ clientId: 'b', name: 'webora/text' },
				'root',
				2,
				isEmpty
			)
		).toEqual( { type: 'insert', rootClientId: 'root', index: 3 } );
		expect( insertTarget( null, '', -1, isEmpty ) ).toEqual( {
			type: 'append',
		} );
	} );
} );
