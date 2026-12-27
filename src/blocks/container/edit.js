/**
 * WordPress dependencies
 */
import {
	BlockControls,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { useSelect } from '@wordpress/data';

/**
 * Internal dependencies
 */
import { LinkToolbar } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { resolveTagName } from './constants';
import { ContainerInspector } from './inspector';
import { LayoutPicker } from './layout-picker';
import { ContainerLinkPanel } from './link-panel';

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const TagName = resolveTagName( attributes.tagName );
	const { styleRef, hasOverlay, providerProps } = useWeboraBlock( props );
	const hasInnerBlocks = useSelect(
		( select ) =>
			select( 'core/block-editor' ).getBlockCount( clientId ) > 0,
		[ clientId ]
	);
	const className = [
		hasOverlay && 'wb-has-overlay',
		! hasInnerBlocks && 'wb-is-empty',
	]
		.filter( Boolean )
		.join( ' ' );
	const innerBlocksProps = useInnerBlocksProps(
		useBlockProps( { ref: styleRef, className: className || undefined } ),
		{
			renderAppender: hasInnerBlocks ? false : LayoutPicker,
		}
	);

	return (
		<StyleProvider { ...providerProps }>
			<ContainerInspector
				attributes={ attributes }
				setAttributes={ setAttributes }
				clientId={ clientId }
			/>
			{ ! attributes.wbDynamic?.url && (
				<BlockControls group="block">
					<LinkToolbar
						url={ attributes.url }
						linkTarget={ attributes.linkTarget }
						rel={ attributes.rel }
						onChange={ setAttributes }
					/>
				</BlockControls>
			) }
			<InspectorControls>
				<ContainerLinkPanel
					attributes={ attributes }
					setAttributes={ setAttributes }
					clientId={ clientId }
				/>
			</InspectorControls>
			<TagName { ...innerBlocksProps } />
		</StyleProvider>
	);
}
