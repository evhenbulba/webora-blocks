/**
 * Internal dependencies
 */
import {
	accordion,
	button,
	buttons,
	grid,
	header,
	r,
	section,
	stack,
} from '../kit';

const QUESTIONS = [
	[
		'How do I get started?',
		'Create an account, pick a plan and follow the setup guide. Most people are ready in less than ten minutes.',
	],
	[
		'Can I change my plan later?',
		'Yes. You can move to another plan at any time, and the price is adjusted from the next billing period.',
	],
	[
		'Do you offer refunds?',
		'If the service is not right for you, write to us within 30 days and we will refund the payment in full.',
	],
	[
		'Is my data safe?',
		'Your data is encrypted in transit and at rest, backed up every day and never shared with third parties.',
	],
	[
		'How can I contact support?',
		'Send us a message from the contact page. We answer every request within one business day.',
	],
];

export const faqAccordion = () => [
	section( [
		header( {
			eyebrow: 'FAQ',
			title: 'Frequently asked questions',
			lead: 'Everything you need to know before you start. Cannot find an answer? Get in touch with us.',
		} ),
		accordion( QUESTIONS, {
			values: {
				maxWidth: r( '800px' ),
				margin: r( { left: 'auto', right: 'auto' } ),
			},
		} ),
	] ),
];

export const faqSplit = () => [
	section( [
		grid(
			[
				stack(
					[
						header( {
							eyebrow: 'Support',
							title: 'Questions and answers',
							lead: 'Here are the questions we hear most often. We are happy to help with anything else.',
							center: false,
						} ),
						buttons( [
							button( 'Contact us', { outline: true } ),
						] ),
					],
					{ gap: '32px' }
				),
				accordion( QUESTIONS.slice( 0, 4 ) ),
			],
			{
				columns: r( '2fr 3fr', undefined, '1fr' ),
				gap: '64px',
				mobileGap: '40px',
			}
		),
	] ),
];
