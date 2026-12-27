/**
 * Internal dependencies
 */
import {
	FONT,
	badge,
	button,
	buttons,
	card,
	check,
	eyebrow,
	grid,
	header,
	heading,
	image,
	r,
	section,
	sides,
	slider,
	stack,
	tabs,
	text,
} from '../kit';

const feature = ( icon, title, description ) =>
	stack( [
		badge( icon ),
		heading( title, { level: 3, size: 'h3' } ),
		text( description, { muted: true } ),
	] );

export const featuresIcons = () => [
	section( [
		header( {
			eyebrow: 'Features',
			title: 'Everything you need to launch',
			lead: 'Tools that save time today and still make sense as your site grows.',
		} ),
		grid(
			[
				feature(
					'zap',
					'Fast by default',
					'Clean markup and only the styles a page uses keep every page quick.'
				),
				feature(
					'shield-check',
					'Reliable',
					'Built on the block editor, so your content stays yours and keeps working.'
				),
				feature(
					'sparkles',
					'Easy to customize',
					'Change spacing, colors and type for each device without writing code.'
				),
			],
			{ gap: '40px', mobileGap: '32px' }
		),
	] ),
];

const featureCard = ( icon, title, description, values = {} ) =>
	card(
		[
			badge( icon ),
			heading( title, { level: 3, size: 'h4' } ),
			text( description, { muted: true } ),
		],
		{ gap: '12px', values: { padding: r( sides( '24px' ) ), ...values } }
	);

export const featuresGrid = () => [
	section( [
		header( {
			eyebrow: 'Why choose us',
			title: 'Small details, big difference',
			lead: 'Everything here was designed to make building and maintaining a site easier.',
		} ),
		grid(
			[
				featureCard(
					'layers',
					'Flexible layouts',
					'Flexbox and grid with settings for every device.'
				),
				featureCard(
					'gauge',
					'Performance',
					'Styles load only for the blocks on the page.'
				),
				featureCard(
					'users',
					'For teams',
					'Shared presets keep every page on brand.'
				),
				featureCard(
					'clock',
					'Save time',
					'Start from sections instead of a blank page.'
				),
				featureCard(
					'rocket',
					'Quick launch',
					'Publish a polished page in an afternoon.'
				),
				featureCard(
					'heart-handshake',
					'Support',
					'Clear documentation and friendly help.'
				),
				featureCard(
					'sparkles',
					'Effects',
					'Hover states, shadows and entrance animations.'
				),
				featureCard(
					'shield-check',
					'Safe updates',
					'Content is regular blocks, with no lock-in.'
				),
			],
			{ columns: r( 'repeat(4, 1fr)', 'repeat(2, 1fr)', '1fr' ) }
		),
	] ),
];

const split = ( file, title, description, reverse = false ) =>
	grid(
		[
			image( file, {
				width: 800,
				height: 600,
				values: reverse ? { order: r( 2, undefined, 0 ) } : {},
			} ),
			stack(
				[
					heading( title, { level: 3, size: 'h2' } ),
					text( description, { size: 'lead', muted: true } ),
					buttons( [
						button( 'Learn more', {
							outline: true,
							icon: 'arrow-right',
						} ),
					] ),
				],
				{ gap: '20px' }
			),
		],
		{
			columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
			gap: '64px',
			mobileGap: '24px',
			values: { alignItems: r( 'center' ) },
		}
	);

export const featuresAlternating = () => [
	section(
		[
			header( {
				eyebrow: 'How it helps',
				title: 'Built for the way you work',
			} ),
			split(
				'feature-1.svg',
				'Design every detail',
				'Spacing, typography, borders and effects, with a value for every device.'
			),
			split(
				'feature-2.svg',
				'Reuse what works',
				'Save a style as a preset and apply it to any block in one click.',
				true
			),
			split(
				'feature-3.svg',
				'Show your latest content',
				'Lists of posts update themselves and look like the rest of your design.'
			),
		],
		{
			inner: {
				gap: r( { row: '96px', column: '96px' }, undefined, {
					row: '56px',
					column: '56px',
				} ),
			},
		}
	),
];

export const featuresChecklist = () => [
	section( [
		grid(
			[
				stack(
					[
						eyebrow( 'Why us' ),
						heading( 'A builder that respects your theme' ),
						text(
							'Colors and fonts come from your theme, so every section fits in from the start.',
							{ size: 'lead', muted: true }
						),
						buttons( [ button( 'Get started' ) ] ),
					],
					{ gap: '20px' }
				),
				card( [
					check(
						'Works with any block theme and most classic themes'
					),
					check( 'Settings for desktop, tablet and mobile' ),
					check( 'Hover and focus states for colors and borders' ),
					check( 'Style presets shared across the site' ),
					check( 'Design tokens in Global Styles' ),
					check( 'No extra scripts on your pages' ),
				] ),
			],
			{
				columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
				gap: '64px',
				mobileGap: '32px',
				values: { alignItems: r( 'center' ) },
			}
		),
	] ),
];

const step = ( number, title, description ) =>
	stack( [
		text( number, {
			raw: true,
			values: {
				fontSize: FONT.stat,
				fontWeight: r( '700' ),
				lineHeight: r( 1 ),
				opacity: r( 0.3 ),
			},
		} ),
		heading( title, { level: 3, size: 'h3' } ),
		text( description, { muted: true } ),
	] );

export const featuresSteps = () => [
	section( [
		header( {
			eyebrow: 'How it works',
			title: 'From idea to launch in three steps',
		} ),
		grid(
			[
				step(
					'01',
					'Pick a section',
					'Browse the library and insert the sections you need.'
				),
				step(
					'02',
					'Make it yours',
					'Replace text and images, then fine-tune the layout.'
				),
				step(
					'03',
					'Publish',
					'Check the page on every device and go live.'
				),
			],
			{ gap: '40px', mobileGap: '32px' }
		),
	] ),
];

const tabPanel = ( file, title, description, items ) =>
	grid(
		[
			stack(
				[
					heading( title, { level: 3, size: 'h3' } ),
					text( description, { muted: true } ),
					stack( items.map( check ), { gap: '12px' } ),
				],
				{ gap: '20px' }
			),
			image( file, { width: 800, height: 600 } ),
		],
		{
			columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
			gap: '64px',
			mobileGap: '24px',
			values: { alignItems: r( 'center' ) },
		}
	);

export const featuresTabs = () => [
	section( [
		header( {
			eyebrow: 'Product tour',
			title: 'One tool for every step',
			lead: 'Plan, build and grow without switching between apps.',
		} ),
		tabs(
			[
				[
					'Plan',
					[
						tabPanel(
							'feature-1.svg',
							'Plan the whole site',
							'Collect ideas, sketch pages and agree on the structure before anyone writes a line.',
							[
								'Shared page map',
								'Comments on every page',
								'Ready-made sections',
							]
						),
					],
				],
				[
					'Build',
					[
						tabPanel(
							'feature-2.svg',
							'Build without code',
							'Arrange sections, set spacing and colors for each device and see the result at once.',
							[
								'Responsive controls',
								'Style presets',
								'Live preview',
							]
						),
					],
				],
				[
					'Grow',
					[
						tabPanel(
							'feature-3.svg',
							'Grow with your audience',
							'Add pages, posts and new sections as your business grows; the design stays consistent.',
							[
								'Fast pages',
								'Search-friendly markup',
								'Design export and import',
							]
						),
					],
				],
			],
			{ center: true }
		),
	] ),
];

export const featuresCarousel = () => [
	section( [
		header( {
			eyebrow: 'Features',
			title: 'Built for the way you work',
			lead: 'Swipe through the tools that make building pages faster.',
		} ),
		slider(
			[
				[
					'layers',
					'Flexible layouts',
					'Flexbox and grid with settings for every device.',
				],
				[
					'gauge',
					'Performance',
					'Styles load only for the blocks on the page.',
				],
				[
					'users',
					'For teams',
					'Shared presets keep every page on brand.',
				],
				[
					'sparkles',
					'Effects',
					'Hover states, shadows and entrance animations.',
				],
				[
					'shield-check',
					'Safe updates',
					'Content is regular blocks, with no lock-in.',
				],
			].map( ( item ) => [
				// Cards grow to the height of the tallest slide.
				featureCard( ...item, { flexGrow: r( 1 ) } ),
			] ),
			{ label: 'Features', arrows: 'sides' }
		),
	] ),
];
