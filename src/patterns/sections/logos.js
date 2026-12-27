/**
 * Internal dependencies
 */
import { image, r, row, section, slider, stack, text } from '../kit';

const logo = ( i, width, values = {} ) =>
	image( `logo-${ i }.svg`, {
		alt: 'Company logo',
		width: 160,
		height: 48,
		radius: null,
		values: { width, opacity: r( 0.8 ), ...values },
	} );

export const logosRow = () => [
	section(
		[
			stack(
				[
					text( 'Trusted by teams at companies of every size', {
						muted: true,
					} ),
					row(
						[ 1, 2, 3, 4, 5, 6 ].map( ( i ) =>
							logo( i, r( '140px', undefined, '110px' ) )
						),
						{ gap: '48px', justify: 'center', align: 'center' }
					),
				],
				{ gap: '32px', center: true }
			),
		],
		{ space: 'compact' }
	),
];

// The slider sits outside the centered stack: centering would shrink it to
// the width of its content.
export const logosCarousel = () => [
	section(
		[
			stack(
				[
					text( 'Trusted by teams at companies of every size', {
						muted: true,
					} ),
				],
				{ center: true }
			),
			slider(
				[ 1, 2, 3, 4, 5, 6 ].map( ( i ) => [
					logo( i, r( '100%' ), { maxWidth: r( '160px' ) } ),
				] ),
				{
					label: 'Our customers',
					perView: r( 5, 3, 2 ),
					gap: r( '48px', undefined, '24px' ),
					arrows: 'none',
					dots: false,
					autoplay: 3000,
				}
			),
		],
		{
			space: 'compact',
			inner: { gap: r( { row: '32px', column: '32px' } ) },
		}
	),
];
