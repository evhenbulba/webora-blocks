/**
 * Internal dependencies
 */
import { heroBackground, heroCentered, heroSplit } from './sections/hero';
import {
	featuresAlternating,
	featuresGrid,
	featuresIcons,
	featuresSteps,
} from './sections/features';
import { ctaBanner, ctaSimple } from './sections/cta';
import { testimonialQuote, testimonialsCards } from './sections/testimonials';
import { pricingThree, pricingTwo } from './sections/pricing';
import { teamGrid } from './sections/team';
import { statsSplit } from './sections/stats';
import { logosRow } from './sections/logos';
import { postsFeatured, postsGrid } from './sections/posts';
import { contactColumns } from './sections/contact';

// The first section of a page carries the only h1.
export const pageLanding = () => [
	...heroSplit( { level: 1 } ),
	...logosRow(),
	...featuresIcons(),
	...featuresAlternating(),
	...testimonialsCards(),
	...pricingThree(),
	...ctaBanner(),
];

export const pageAbout = () => [
	...heroCentered( {
		level: 1,
		label: 'About us',
		title: 'We help people build better websites',
		lead: 'A small team with a big love for the open web, good design and fast pages.',
	} ),
	...statsSplit(),
	...teamGrid(),
	...testimonialQuote(),
	...ctaSimple( { title: 'Want to work with us?', action: 'Get in touch' } ),
];

export const pageServices = () => [
	...heroBackground( {
		level: 1,
		label: 'Services',
		title: 'Design, development and support under one roof',
		lead: 'From the first sketch to regular updates, we take care of your website.',
	} ),
	...featuresGrid(),
	...featuresSteps(),
	...pricingTwo(),
	...contactColumns(),
];

// Featured shows 5 posts (1 + 4), so the grid starts after them.
export const pageBlog = () => [
	...heroCentered( {
		level: 1,
		label: 'Blog',
		title: 'Stories, guides and news',
		lead: 'Ideas and practical tips for building better websites.',
		actions: false,
	} ),
	...postsFeatured(),
	...postsGrid( { title: 'More articles', offset: 5 } ),
	...ctaSimple( { title: 'Never miss a new article', action: 'Subscribe' } ),
];
