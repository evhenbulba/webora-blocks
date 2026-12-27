/**
 * WordPress dependencies
 */
import {
	BlockControls,
	InspectorControls,
	RichText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { ToolbarButton } from '@wordpress/components';
import { useDispatch, useRegistry, useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { StatePanel, StylePanel } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { otherItems } from '../accordion/open';
import { AccordionIcon } from './icon';

const TEMPLATE = [ [ 'webora/text' ] ];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId, context, isSelected } = props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const registry = useRegistry();
	const { updateBlockAttributes } = useDispatch( 'core/block-editor' );
	const hasSelectedChild = useSelect(
		( select ) =>
			select( 'core/block-editor' ).hasSelectedInnerBlock(
				clientId,
				true
			),
		[ clientId ]
	);
	// Shown while it is edited; on the site only `open` items start open.
	const isOpen = attributes.open || isSelected || hasSelectedChild;
	const icon = context[ 'webora/accordionIcon' ] ?? 'chevron';
	const atStart = context[ 'webora/accordionIconPosition' ] === 'start';
	const blockProps = useBlockProps( {
		ref: styleRef,
		// The same [open] as on the site, so part states preview here too.
		open: isOpen || undefined,
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'wp-block-webora-accordion-item__content',
			hidden: ! isOpen,
		},
		{ template: TEMPLATE }
	);

	const toggleOpen = () => {
		const open = ! attributes.open;
		setAttributes( { open } );
		if ( open && context[ 'webora/accordionSingle' ] ) {
			const { getBlockOrder, getBlockRootClientId } =
				registry.select( 'core/block-editor' );
			const others = otherItems(
				getBlockOrder( getBlockRootClientId( clientId ) ),
				clientId
			);
			if ( others.length ) {
				updateBlockAttributes( others, { open: false } );
			}
		}
	};

	return (
		<StyleProvider { ...providerProps }>
			<BlockControls group="other">
				<ToolbarButton
					isPressed={ attributes.open }
					onClick={ toggleOpen }
				>
					{ __( 'Open by default', 'webora-blocks' ) }
				</ToolbarButton>
			</BlockControls>
			<InspectorControls group="styles">
				<StatePanel
					title={ __( 'Color', 'webora-blocks' ) }
					props={ [ 'color', 'backgroundColor' ] }
				/>
				<StatePanel
					title={ __( 'Border', 'webora-blocks' ) }
					props={ [ 'border', 'borderRadius', 'boxShadow' ] }
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'padding', 'margin' ] }
				/>
			</InspectorControls>
			<div { ...blockProps }>
				<div className="wp-block-webora-accordion-item__header">
					{ atStart && <AccordionIcon icon={ icon } /> }
					<RichText
						tagName="span"
						className="wp-block-webora-accordion-item__title"
						value={ attributes.title }
						onChange={ ( title ) => setAttributes( { title } ) }
						placeholder={ __( 'Item title', 'webora-blocks' ) }
						allowedFormats={ [
							'core/bold',
							'core/italic',
							'core/code',
						] }
						withoutInteractiveFormatting
					/>
					{ ! atStart && <AccordionIcon icon={ icon } /> }
				</div>
				<div { ...innerBlocksProps } />
			</div>
		</StyleProvider>
	);
}
