export const ALLOWED_TAGS = [
	'div',
	'section',
	'article',
	'header',
	'footer',
	'main',
	'aside',
	'nav',
];

export function resolveTagName( tagName ) {
	return ALLOWED_TAGS.includes( tagName ) ? tagName : 'div';
}
