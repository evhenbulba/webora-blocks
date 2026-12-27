/**
 * Internal dependencies
 */
import metadata from '../../../src/blocks/container/block.json';
import { LAYOUTS } from '../../../src/blocks/container/layouts';
import schema from '../../../schema/style-schema.json';
import { sanitize } from '../../../src/style-engine';

const collectStyles = ( name, attributes, innerBlocks = [] ) => [
	[ name, attributes?.wbStyle ],
	...innerBlocks.flatMap( ( [ , innerAttributes, nested ] ) =>
		collectStyles( `${ name } > inner`, innerAttributes, nested )
	),
];

describe( 'container variations and layouts', () => {
	it( 'declares the expected variations', () => {
		expect(
			metadata.variations.map( ( variation ) => variation.name )
		).toEqual( [ 'section', 'buttons' ] );
	} );

	it( 'only use valid style values', () => {
		metadata.variations
			.flatMap( ( variation ) =>
				collectStyles(
					variation.name,
					variation.attributes,
					variation.innerBlocks
				)
			)
			.concat(
				LAYOUTS.map( ( { name, values } ) => [
					name,
					{ version: 1, values },
				] )
			)
			.filter( ( [ , wbStyle ] ) => wbStyle )
			.forEach( ( [ name, wbStyle ] ) => {
				const normalized = sanitize( schema, wbStyle );
				Object.entries( wbStyle.values ).forEach(
					( [ prop, devices ] ) => {
						expect( [
							name,
							prop,
							Object.keys( normalized.values[ prop ] ?? {} ),
						] ).toEqual( [ name, prop, Object.keys( devices ) ] );
					}
				);
			} );
	} );
} );
