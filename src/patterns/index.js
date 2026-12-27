/**
 * Internal dependencies
 */
import {
	heroBackground,
	heroCentered,
	heroSplit,
	heroStats,
} from './sections/hero';
import {
	featuresAlternating,
	featuresChecklist,
	featuresGrid,
	featuresIcons,
	featuresSteps,
	featuresTabs,
	featuresCarousel,
} from './sections/features';
import { ctaBanner, ctaSimple, ctaSplit } from './sections/cta';
import {
	testimonialQuote,
	testimonialsCards,
	testimonialsCarousel,
} from './sections/testimonials';
import { pricingTabs, pricingThree, pricingTwo } from './sections/pricing';
import { teamBios, teamGrid } from './sections/team';
import { statsRow, statsSplit } from './sections/stats';
import { logosCarousel, logosRow } from './sections/logos';
import { galleryGrid } from './sections/gallery';
import { postsCarousel, postsFeatured, postsGrid } from './sections/posts';
import { faqAccordion, faqSplit } from './sections/faq';
import { contactColumns } from './sections/contact';
import { pageAbout, pageBlog, pageLanding, pageServices } from './pages';

// Same order and slugs as Library::categories() in PHP.
export const CATEGORIES = [
	'webora-hero',
	'webora-features',
	'webora-cta',
	'webora-testimonials',
	'webora-pricing',
	'webora-team',
	'webora-stats',
	'webora-logos',
	'webora-gallery',
	'webora-posts',
	'webora-faq',
	'webora-contact',
	'webora-pages',
];

// Offered in the "Choose a pattern" modal of new pages.
const PAGE = { postTypes: [ 'page' ], blockTypes: [ 'core/post-content' ] };

export const PATTERNS = [
	{
		slug: 'hero-centered',
		title: 'Centered hero',
		categories: [ 'webora-hero' ],
		keywords: [ 'banner', 'header', 'landing' ],
		blocks: heroCentered,
	},
	{
		slug: 'hero-split',
		title: 'Hero with illustration',
		categories: [ 'webora-hero' ],
		keywords: [ 'banner', 'header', 'image' ],
		blocks: heroSplit,
	},
	{
		slug: 'hero-background',
		title: 'Hero with background image',
		categories: [ 'webora-hero' ],
		keywords: [ 'banner', 'cover', 'overlay' ],
		blocks: heroBackground,
	},
	{
		slug: 'hero-stats',
		title: 'Hero with numbers',
		categories: [ 'webora-hero' ],
		keywords: [ 'banner', 'statistics', 'numbers' ],
		blocks: heroStats,
	},
	{
		slug: 'features-icons',
		title: 'Features with icons',
		categories: [ 'webora-features' ],
		keywords: [ 'services', 'benefits', 'icons' ],
		blocks: featuresIcons,
	},
	{
		slug: 'features-grid',
		title: 'Features grid',
		categories: [ 'webora-features' ],
		keywords: [ 'services', 'benefits', 'cards' ],
		blocks: featuresGrid,
	},
	{
		slug: 'features-alternating',
		title: 'Alternating features',
		categories: [ 'webora-features' ],
		keywords: [ 'services', 'image', 'text' ],
		blocks: featuresAlternating,
	},
	{
		slug: 'features-checklist',
		title: 'Features checklist',
		categories: [ 'webora-features' ],
		keywords: [ 'list', 'benefits', 'checkmarks' ],
		blocks: featuresChecklist,
	},
	{
		slug: 'features-steps',
		title: 'How it works',
		categories: [ 'webora-features' ],
		keywords: [ 'steps', 'process', 'timeline' ],
		blocks: featuresSteps,
	},
	{
		slug: 'features-tabs',
		title: 'Features in tabs',
		categories: [ 'webora-features' ],
		keywords: [ 'tabs', 'product tour', 'overview' ],
		blocks: featuresTabs,
	},
	{
		slug: 'features-carousel',
		title: 'Features carousel',
		categories: [ 'webora-features' ],
		keywords: [ 'carousel', 'slider', 'cards' ],
		blocks: featuresCarousel,
	},
	{
		slug: 'cta-banner',
		title: 'Call to action banner',
		categories: [ 'webora-cta' ],
		keywords: [ 'banner', 'button', 'signup' ],
		blocks: ctaBanner,
	},
	{
		slug: 'cta-split',
		title: 'Call to action, two columns',
		categories: [ 'webora-cta' ],
		keywords: [ 'button', 'contact', 'project' ],
		blocks: ctaSplit,
	},
	{
		slug: 'cta-simple',
		title: 'Simple call to action',
		categories: [ 'webora-cta' ],
		keywords: [ 'button', 'minimal' ],
		blocks: ctaSimple,
	},
	{
		slug: 'testimonials-cards',
		title: 'Testimonial cards',
		categories: [ 'webora-testimonials' ],
		keywords: [ 'reviews', 'quotes', 'customers' ],
		blocks: testimonialsCards,
	},
	{
		slug: 'testimonial-quote',
		title: 'Large testimonial',
		categories: [ 'webora-testimonials' ],
		keywords: [ 'review', 'quote' ],
		blocks: testimonialQuote,
	},
	{
		slug: 'testimonials-carousel',
		title: 'Testimonials carousel',
		categories: [ 'webora-testimonials' ],
		keywords: [ 'carousel', 'slider', 'reviews', 'quotes' ],
		blocks: testimonialsCarousel,
	},
	{
		slug: 'pricing-three',
		title: 'Pricing: three plans',
		categories: [ 'webora-pricing' ],
		keywords: [ 'plans', 'prices', 'table' ],
		blocks: pricingThree,
	},
	{
		slug: 'pricing-two',
		title: 'Pricing: two plans',
		categories: [ 'webora-pricing' ],
		keywords: [ 'plans', 'prices' ],
		blocks: pricingTwo,
	},
	{
		slug: 'pricing-tabs',
		title: 'Pricing: monthly and yearly',
		categories: [ 'webora-pricing' ],
		keywords: [ 'plans', 'prices', 'tabs', 'yearly' ],
		blocks: pricingTabs,
	},
	{
		slug: 'team-grid',
		title: 'Team grid',
		categories: [ 'webora-team' ],
		keywords: [ 'people', 'staff', 'about' ],
		blocks: teamGrid,
	},
	{
		slug: 'team-bios',
		title: 'Team with bios',
		categories: [ 'webora-team' ],
		keywords: [ 'people', 'staff', 'about' ],
		blocks: teamBios,
	},
	{
		slug: 'stats-row',
		title: 'Numbers',
		categories: [ 'webora-stats' ],
		keywords: [ 'statistics', 'counters', 'facts' ],
		blocks: statsRow,
	},
	{
		slug: 'stats-split',
		title: 'Numbers with text',
		categories: [ 'webora-stats' ],
		keywords: [ 'statistics', 'results' ],
		blocks: statsSplit,
	},
	{
		slug: 'logos-row',
		title: 'Logos',
		categories: [ 'webora-logos' ],
		keywords: [ 'clients', 'partners', 'brands' ],
		blocks: logosRow,
	},
	{
		slug: 'logos-carousel',
		title: 'Logos carousel',
		categories: [ 'webora-logos' ],
		keywords: [ 'carousel', 'slider', 'clients', 'brands' ],
		blocks: logosCarousel,
	},
	{
		slug: 'gallery-grid',
		title: 'Gallery',
		categories: [ 'webora-gallery' ],
		keywords: [ 'images', 'portfolio', 'lightbox' ],
		blocks: galleryGrid,
	},
	{
		slug: 'posts-grid',
		title: 'Latest posts',
		categories: [ 'webora-posts' ],
		keywords: [ 'blog', 'articles', 'news' ],
		blocks: postsGrid,
	},
	{
		slug: 'posts-featured',
		title: 'Featured post and list',
		categories: [ 'webora-posts' ],
		keywords: [ 'blog', 'articles', 'magazine' ],
		blocks: postsFeatured,
	},
	{
		slug: 'latest-posts-carousel',
		title: 'Latest posts carousel',
		categories: [ 'webora-posts' ],
		keywords: [ 'carousel', 'slider', 'blog', 'news' ],
		blocks: postsCarousel,
	},
	{
		slug: 'faq-accordion',
		title: 'FAQ',
		categories: [ 'webora-faq' ],
		keywords: [ 'questions', 'answers', 'accordion' ],
		blocks: faqAccordion,
	},
	{
		slug: 'faq-split',
		title: 'FAQ with contact',
		categories: [ 'webora-faq' ],
		keywords: [ 'questions', 'support', 'accordion' ],
		blocks: faqSplit,
	},
	{
		slug: 'contact-columns',
		title: 'Contact details',
		categories: [ 'webora-contact' ],
		keywords: [ 'email', 'phone', 'address' ],
		blocks: contactColumns,
	},
	{
		slug: 'page-landing',
		title: 'Landing page',
		categories: [ 'webora-pages' ],
		keywords: [ 'home', 'landing', 'marketing' ],
		...PAGE,
		blocks: pageLanding,
	},
	{
		slug: 'page-about',
		title: 'About page',
		categories: [ 'webora-pages' ],
		keywords: [ 'about', 'team', 'company' ],
		...PAGE,
		blocks: pageAbout,
	},
	{
		slug: 'page-services',
		title: 'Services page',
		categories: [ 'webora-pages' ],
		keywords: [ 'services', 'pricing', 'contact' ],
		...PAGE,
		blocks: pageServices,
	},
	{
		slug: 'page-blog',
		title: 'Blog page',
		categories: [ 'webora-pages' ],
		keywords: [ 'blog', 'posts', 'news' ],
		...PAGE,
		blocks: pageBlog,
	},
];
