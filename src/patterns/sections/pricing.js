/**
 * Internal dependencies
 */
import {
	FONT,
	button,
	buttons,
	card,
	check,
	eyebrow,
	grid,
	header,
	heading,
	r,
	row,
	section,
	stack,
	tabs,
	text,
} from '../kit';

const plan = ( {
	name,
	description,
	price,
	features,
	action,
	popular = false,
	period = 'per month',
} ) =>
	card(
		[
			popular && eyebrow( 'Most popular' ),
			heading( name, { level: 3, size: 'h3' } ),
			text( description, { muted: true } ),
			row(
				[
					text( price, {
						values: {
							fontSize: FONT.stat,
							fontWeight: r( '700' ),
							lineHeight: r( 1 ),
						},
					} ),
					text( period, { muted: true } ),
				],
				{ gap: '8px', align: 'baseline' }
			),
			stack( features.map( check ), {
				gap: '12px',
				values: { flexGrow: r( 1 ) },
			} ),
			buttons( [ button( action, { outline: ! popular } ) ] ),
		],
		{ gap: '20px', highlight: popular }
	);

export const pricingThree = () => [
	section( [
		header( {
			eyebrow: 'Pricing',
			title: 'Simple, transparent pricing',
			lead: 'Choose a plan that fits today and change it any time.',
		} ),
		grid(
			[
				plan( {
					name: 'Starter',
					description: 'For personal projects and first experiments.',
					price: '$0',
					features: [
						'1 website',
						'All sections and pages',
						'Community support',
					],
					action: 'Start for free',
				} ),
				plan( {
					name: 'Pro',
					description: 'For freelancers and growing businesses.',
					price: '$29',
					features: [
						'5 websites',
						'Style presets',
						'Priority email support',
						'Design export and import',
					],
					action: 'Choose Pro',
					popular: true,
				} ),
				plan( {
					name: 'Business',
					description: 'For teams that manage many sites.',
					price: '$79',
					features: [
						'Unlimited websites',
						'Shared presets for the team',
						'Dedicated onboarding',
						'Phone support',
					],
					action: 'Contact sales',
				} ),
			],
			{ columns: r( 'repeat(3, 1fr)', '1fr' ) }
		),
	] ),
];

export const pricingTwo = () => [
	section( [
		header( {
			eyebrow: 'Plans',
			title: 'Pick the plan that suits you',
		} ),
		grid(
			[
				plan( {
					name: 'Basic',
					description: 'Everything you need for a small website.',
					price: '$15',
					features: [
						'Up to 10 pages',
						'All sections',
						'Email support',
					],
					action: 'Choose Basic',
				} ),
				plan( {
					name: 'Premium',
					description: 'For businesses that grow every month.',
					price: '$45',
					features: [
						'Unlimited pages',
						'Style presets',
						'Priority support',
						'Monthly design review',
					],
					action: 'Choose Premium',
					popular: true,
				} ),
			],
			{
				columns: r( 'repeat(2, 1fr)', undefined, '1fr' ),
				values: {
					maxWidth: r( '880px' ),
					margin: r( { left: 'auto', right: 'auto' } ),
				},
			}
		),
	] ),
];

const PLANS = [
	{
		name: 'Starter',
		description: 'For personal projects and first experiments.',
		features: [
			'1 website',
			'All sections and pages',
			'Community support',
		],
		action: 'Start for free',
	},
	{
		name: 'Pro',
		description: 'For freelancers and growing businesses.',
		features: [
			'5 websites',
			'Style presets',
			'Priority email support',
			'Design export and import',
		],
		action: 'Choose Pro',
		popular: true,
	},
	{
		name: 'Business',
		description: 'For teams that manage many sites.',
		features: [
			'Unlimited websites',
			'Shared presets for the team',
			'Dedicated onboarding',
			'Phone support',
		],
		action: 'Contact sales',
	},
];

const plans = ( prices, period ) =>
	grid(
		PLANS.map( ( item, index ) =>
			plan( { ...item, price: prices[ index ], period } )
		),
		{ columns: r( 'repeat(3, 1fr)', '1fr' ) }
	);

export const pricingTabs = () => [
	section( [
		header( {
			eyebrow: 'Pricing',
			title: 'Pay monthly or save with a yearly plan',
			lead: 'Switch between plans at any time. Yearly plans include two months for free.',
		} ),
		tabs(
			[
				[ 'Monthly', [ plans( [ '$0', '$29', '$79' ], 'per month' ) ] ],
				[ 'Yearly', [ plans( [ '$0', '$290', '$790' ], 'per year' ) ] ],
			],
			{ center: true }
		),
	] ),
];
