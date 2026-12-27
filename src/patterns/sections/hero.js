/**
 * Internal dependencies
 */
import {
	CARD_BORDER,
	OVERLAY,
	asset,
	button,
	buttons,
	eyebrow,
	grid,
	header,
	heading,
	image,
	r,
	section,
	stack,
	stat,
	text,
} from '../kit';

export const heroCentered = ( {
	level = 2,
	label = 'New',
	title = 'Build a website your visitors remember',
	lead = 'Flexible layouts, clear typography and smooth effects, right in the block editor you already know.',
	actions = true,
} = {} ) => [
	section(
		[
			stack(
				[
					eyebrow( label ),
					heading( title, { level, size: 'display' } ),
					text( lead, { size: 'lead', muted: true } ),
					actions &&
						buttons(
							[
								button( 'Get started' ),
								button( 'Learn more', { outline: true } ),
							],
							{ center: true }
						),
				],
				{
					gap: '24px',
					center: true,
					values: {
						maxWidth: r( '760px' ),
						margin: r( { left: 'auto', right: 'auto' } ),
					},
				}
			),
		],
		{ space: 'large' }
	),
];

export const heroSplit = ( { level = 2 } = {} ) => [
	section(
		[
			grid(
				[
					stack(
						[
							eyebrow( 'Website builder' ),
							heading( 'Launch faster with pages that convert', {
								level,
								size: 'display',
							} ),
							text(
								'Start from a ready-made section, adjust the layout for every device and publish when it looks right.',
								{ size: 'lead', muted: true }
							),
							buttons( [
								button( 'Start for free' ),
								button( 'Book a demo', { outline: true } ),
							] ),
						],
						{ gap: '24px' }
					),
					image( 'hero.svg', { width: 800, height: 600 } ),
				],
				{
					columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
					gap: '64px',
					mobileGap: '40px',
					values: { alignItems: r( 'center' ) },
				}
			),
		],
		{ space: 'large' }
	),
];

export const heroBackground = ( {
	level = 2,
	label = 'Studio',
	title = 'Design that moves your business forward',
	lead = 'We plan, design and build websites that are easy to update and a pleasure to use.',
} = {} ) => [
	section(
		[
			stack(
				[
					eyebrow( label ),
					heading( title, {
						level,
						size: 'display',
						values: { color: r( '#ffffff' ) },
					} ),
					text( lead, {
						size: 'lead',
						values: { opacity: r( 0.9 ) },
					} ),
					buttons(
						[
							// The theme's button color may vanish on the dark overlay.
							button( 'Get in touch', {
								values: {
									backgroundColor: r( '#ffffff' ),
									color: r( '#111111' ),
								},
							} ),
							button( 'Our work', { outline: true } ),
						],
						{ center: true }
					),
				],
				{
					gap: '24px',
					center: true,
					values: {
						maxWidth: r( '760px' ),
						margin: r( { left: 'auto', right: 'auto' } ),
					},
				}
			),
		],
		{
			space: 'large',
			values: {
				display: r( 'flex' ),
				alignItems: r( 'center' ),
				minHeight: r( '640px', undefined, '520px' ),
				color: r( '#ffffff' ),
				backgroundImage: r( { url: asset( 'hero-background.svg' ) } ),
				backgroundPosition: r( 'center' ),
				backgroundSize: r( 'cover' ),
				overlayColor: r( OVERLAY ),
			},
			inner: { flexGrow: r( 1 ) },
		}
	),
];

export const heroStats = ( { level = 2 } = {} ) => [
	section(
		[
			header( {
				eyebrow: 'Trusted platform',
				title: 'Grow your audience with a site that keeps up',
				lead: 'Fast pages, clear structure and tools your whole team can use.',
				level,
				size: 'display',
			} ),
			buttons(
				[
					button( 'Get started' ),
					button( 'See pricing', { outline: true } ),
				],
				{ center: true }
			),
			grid(
				[
					stat( '10k+', 'Websites launched' ),
					stat( '99.9%', 'Uptime' ),
					stat( '4.9/5', 'Average rating' ),
					stat( '24/7', 'Support' ),
				],
				{
					columns: r( 'repeat(4, 1fr)', undefined, 'repeat(2, 1fr)' ),
					values: {
						padding: r( { top: '48px' }, undefined, {
							top: '32px',
						} ),
						border: r( {
							top: {
								width: '1px',
								style: 'solid',
								color: CARD_BORDER,
							},
						} ),
					},
				}
			),
		],
		{ space: 'large' }
	),
];
