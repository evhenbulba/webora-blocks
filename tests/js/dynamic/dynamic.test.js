/**
 * External dependencies
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

/**
 * WordPress dependencies
 */
import { createRegistry, RegistryProvider } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { DynamicDataPanel } from '../../../src/dynamic/panel';
import { sourcesFor } from '../../../src/dynamic/sources';
import {
	resolveValue,
	staticAttributes,
} from '../../../src/dynamic/use-dynamic-value';

const POST = {
	id: 5,
	title: { rendered: 'Hello &amp; <em>World</em>' },
	excerpt: { rendered: '<p>One two three four</p>' },
	date: '2026-03-04T10:00:00',
	modified: '2026-03-05T10:00:00',
	author: 2,
	featured_media: 9,
	link: 'https://example.com/hello/',
	categories: [ 3, 4 ],
	meta: { price: 10, list: [ 1 ] },
};

const records = {
	'postType/post/5': POST,
	'root/user/2': { name: 'Ann', link: 'https://example.com/author/ann/' },
	'root/media/9': {
		id: 9,
		alt_text: 'Canola',
		source_url: 'https://example.com/full.jpg',
		media_details: {
			sizes: {
				large: {
					source_url: 'https://example.com/large.jpg',
					width: 1024,
					height: 768,
				},
			},
		},
	},
};

const TAXONOMIES = [ { slug: 'category', name: 'Categories' } ];

const select = () => ( {
	getEntityRecord: ( kind, name, id ) =>
		records[ `${ kind }/${ name }/${ id }` ],
	getEntityRecords: ( kind, name, query ) =>
		kind === 'taxonomy' && name === 'category'
			? query.include.map( ( id ) => ( { id, name: `Term ${ id }` } ) )
			: null,
	getTaxonomy: ( slug ) =>
		slug === 'category' ? { slug, rest_base: 'categories' } : undefined,
	getTaxonomies: () => TAXONOMIES,
} );

const context = { postId: 5, postType: 'post' };
const value = ( spec, sizeSlug ) =>
	resolveValue( select, spec, context, sizeSlug )?.value;

describe( 'dynamic values in the editor', () => {
	it( 'lists sources by field type', () => {
		expect( sourcesFor( 'url' ) ).toEqual( [
			'post-meta',
			'post-permalink',
			'author-archive',
		] );
		expect( sourcesFor( 'image' ) ).toEqual( [ 'featured-image' ] );
	} );

	it( 'reads the post, its author, terms and meta', () => {
		expect( value( { source: 'post-title' } ) ).toBe( 'Hello & World' );
		expect( value( { source: 'post-excerpt', length: 2 } ) ).toBe(
			'One two…'
		);
		expect( value( { source: 'post-date', format: 'Y-m-d' } ) ).toBe(
			'2026-03-04'
		);
		expect(
			value( { source: 'post-date', format: 'Y-m-d', modified: true } )
		).toBe( '2026-03-05' );
		expect( value( { source: 'author-name' } ) ).toBe( 'Ann' );
		expect( value( { source: 'author-archive' } ) ).toBe(
			'https://example.com/author/ann/'
		);
		expect( value( { source: 'post-terms', taxonomy: 'category' } ) ).toBe(
			'Term 3, Term 4'
		);
		expect( value( { source: 'post-meta', key: 'price' } ) ).toBe( '10' );
		expect( value( { source: 'post-meta', key: 'list' } ) ).toBe( '' );
		expect( value( { source: 'post-permalink' } ) ).toBe(
			'https://example.com/hello/'
		);
		expect( value( { source: 'comments-count' } ) ).toBeNull();
	} );

	it( 'reads the featured image at the block size', () => {
		expect(
			resolveValue(
				select,
				{ source: 'featured-image' },
				context,
				'large'
			)
		).toEqual( {
			label: 'Featured image',
			value: 'https://example.com/large.jpg',
			id: 9,
			width: 1024,
			height: 768,
			alt: 'Canola',
		} );
		expect(
			resolveValue(
				select,
				{ source: 'featured-image' },
				context,
				'thumbnail'
			).value
		).toBe( 'https://example.com/full.jpg' );
	} );

	it( 'shows the source name without a post', () => {
		expect(
			resolveValue( select, { source: 'post-title' }, {}, 'large' )
		).toEqual( { label: 'Post title', value: null } );
		expect( resolveValue( select, undefined, context ) ).toBeNull();
	} );

	it( 'turns current values into static attributes', () => {
		expect(
			staticAttributes( 'webora/heading', {
				content: { value: 'A & <b>' },
			} )
		).toEqual( { wbDynamic: {}, content: 'A &amp; &lt;b>' } );
		expect(
			staticAttributes( 'webora/image', {
				image: {
					value: 'https://example.com/large.jpg',
					id: 9,
					width: 1024,
					height: 768,
					alt: 'Canola',
				},
				url: { value: 'https://example.com/hello/' },
			} )
		).toEqual( {
			wbDynamic: {},
			id: 9,
			url: 'https://example.com/large.jpg',
			width: 1024,
			height: 768,
			alt: 'Canola',
			href: 'https://example.com/hello/',
		} );
		expect(
			staticAttributes( 'webora/button', { text: { value: null } } )
		).toEqual( { wbDynamic: {} } );
	} );
} );

describe( 'DynamicDataPanel', () => {
	function setup( attributes ) {
		const registry = createRegistry();
		registry.registerStore( 'core', {
			reducer: ( state = {} ) => state,
			selectors: { getTaxonomies: () => select().getTaxonomies() },
		} );
		const setAttributes = jest.fn();
		render(
			<RegistryProvider value={ registry }>
				<DynamicDataPanel
					name="webora/button"
					attributes={ attributes }
					setAttributes={ setAttributes }
					context={ context }
				/>
			</RegistryProvider>
		);
		return setAttributes;
	}

	it( 'connects a field to a source', () => {
		const setAttributes = setup( { wbDynamic: {} } );
		// Closed while nothing is connected.
		fireEvent.click(
			screen.getByRole( 'button', { name: 'Dynamic data' } )
		);
		fireEvent.change(
			screen.getByRole( 'combobox', { name: 'Link source' } ),
			{ target: { value: 'post-permalink' } }
		);
		expect( setAttributes ).toHaveBeenCalledWith( {
			wbDynamic: { url: { source: 'post-permalink' } },
		} );
	} );

	it( 'edits the settings of a source and disconnects a field', () => {
		const setAttributes = setup( {
			wbDynamic: {
				text: { source: 'post-terms', taxonomy: '' },
				url: { source: 'post-permalink' },
			},
		} );
		fireEvent.change(
			screen.getByRole( 'combobox', { name: 'Taxonomy' } ),
			{
				target: { value: 'category' },
			}
		);
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			wbDynamic: {
				text: { source: 'post-terms', taxonomy: 'category' },
				url: { source: 'post-permalink' },
			},
		} );
		fireEvent.change(
			screen.getByRole( 'combobox', { name: 'Link source' } ),
			{ target: { value: '' } }
		);
		expect( setAttributes ).toHaveBeenLastCalledWith( {
			wbDynamic: { text: { source: 'post-terms', taxonomy: '' } },
		} );
	} );
} );
