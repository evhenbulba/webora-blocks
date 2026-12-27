/**
 * Internal dependencies
 */
import {
	CARD_BACKGROUND,
	CARD_BORDER,
	button,
	buttons,
	corners,
	grid,
	heading,
	r,
	section,
	sides,
	stack,
	text,
} from '../kit';

export const ctaBanner = () => [
	section(
		[
			stack(
				[
					heading( 'Ready to build your next page?' ),
					text( 'Pick a section, make it yours and publish today.', {
						size: 'lead',
						muted: true,
					} ),
					buttons(
						[
							button( 'Get started' ),
							button( 'Contact sales', { outline: true } ),
						],
						{ center: true }
					),
				],
				{
					gap: '24px',
					center: true,
					values: {
						padding: r(
							sides( '64px' ),
							sides( '48px' ),
							sides( '32px' )
						),
						backgroundColor: r( CARD_BACKGROUND ),
						borderRadius: r( corners( '24px' ) ),
					},
				}
			),
		],
		{ space: 'compact' }
	),
];

export const ctaSplit = () => [
	section(
		[
			grid(
				[
					stack(
						[
							heading( 'Have a project in mind?' ),
							text(
								'Tell us about it and we will reply within one business day.',
								{
									muted: true,
								}
							),
						],
						{ gap: '12px' }
					),
					buttons(
						[
							button( 'Start a project' ),
							button( 'View our work', { outline: true } ),
						],
						{ justify: r( 'flex-end', undefined, 'flex-start' ) }
					),
				],
				{
					columns: r( '1fr auto', undefined, '1fr' ),
					gap: '32px',
					values: {
						alignItems: r( 'center' ),
						padding: r(
							sides( '48px' ),
							undefined,
							sides( '32px' )
						),
						border: r(
							sides( {
								width: '1px',
								style: 'solid',
								color: CARD_BORDER,
							} )
						),
						borderRadius: r( corners( '24px' ) ),
					},
				}
			),
		],
		{ space: 'compact' }
	),
];

export const ctaSimple = ( {
	title = 'Start building today',
	action = 'Get started',
} = {} ) => [
	section(
		[
			stack(
				[
					heading( title ),
					buttons( [ button( action, { icon: 'arrow-right' } ) ], {
						center: true,
					} ),
				],
				{ gap: '24px', center: true }
			),
		],
		{ space: 'compact' }
	),
];
