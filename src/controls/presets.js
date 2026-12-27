/**
 * WordPress dependencies
 */
import { useSettings } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';

// Slug prefix of design tokens, see DesignSystem\Tokens::PREFIX.
const TOKEN_PREFIX = 'webora-';

const isToken = ( { slug } ) => String( slug ).startsWith( TOKEN_PREFIX );

/**
 * Presets of every origin, in labelled groups with the design tokens first.
 *
 * `useSettings( 'color.palette' )` returns a single origin: one custom color in
 * Global Styles would hide the theme colors and the design tokens.
 *
 * @param {string} path        Setting path, e.g. "color.palette".
 * @param {string} defaultFlag Setting that turns the WordPress presets on.
 * @return {Array} Non-empty groups with name and presets.
 */
export function usePresetGroups( path, defaultFlag ) {
	const [ custom, theme, core, showCore ] = useSettings(
		`${ path }.custom`,
		`${ path }.theme`,
		`${ path }.default`,
		defaultFlag
	);
	const themePresets = theme ?? [];
	return [
		{
			name: __( 'Design System', 'webora-blocks' ),
			presets: themePresets.filter( isToken ),
		},
		{
			name: __( 'Theme', 'webora-blocks' ),
			presets: themePresets.filter( ( preset ) => ! isToken( preset ) ),
		},
		{
			name: __( 'Custom', 'webora-blocks' ),
			presets: custom ?? [],
		},
		{
			name: __( 'WordPress', 'webora-blocks' ),
			presets: showCore ? ( core ?? [] ) : [],
		},
	].filter( ( { presets } ) => presets.length );
}
