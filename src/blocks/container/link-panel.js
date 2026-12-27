/**
 * WordPress dependencies
 */
import { Notice, PanelBody, TextControl } from '@wordpress/components';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Whether the blocks contain a heading the server can use as the link name:
 * a core heading or an Advanced Heading rendered as h1–h6.
 *
 * @param {Array} blocks Blocks with inner blocks.
 * @return {boolean} True when a heading is found.
 */
export function hasHeading( blocks ) {
	return blocks.some(
		( block ) =>
			block.name === 'core/heading' ||
			( block.name === 'webora/heading' &&
				! block.attributes?.tagName ) ||
			hasHeading( block.innerBlocks ?? [] )
	);
}

export function ContainerLinkPanel( { attributes, setAttributes, clientId } ) {
	const heading = useSelect(
		( select ) =>
			hasHeading( select( 'core/block-editor' ).getBlocks( clientId ) ),
		[ clientId ]
	);
	if ( ! attributes.url && ! attributes.wbDynamic?.url ) {
		return null;
	}
	return (
		<PanelBody title={ __( 'Link', 'webora-blocks' ) }>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Link label', 'webora-blocks' ) }
				help={ __(
					'Read by screen readers. Leave empty to use the first heading of the container.',
					'webora-blocks'
				) }
				value={ attributes.linkLabel ?? '' }
				onChange={ ( linkLabel ) => setAttributes( { linkLabel } ) }
			/>
			{ ! attributes.linkLabel?.trim() && ! heading && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'Add a link label or a heading: without them screen readers read out the address.',
						'webora-blocks'
					) }
				</Notice>
			) }
		</PanelBody>
	);
}
