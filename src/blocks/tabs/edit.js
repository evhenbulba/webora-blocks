/**
 * WordPress dependencies
 */
import {
	InspectorControls,
	PlainText,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { Button, PanelBody } from '@wordpress/components';
import { useMergeRefs } from '@wordpress/compose';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { plus } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { ElementStyles, StatePanel, StylePanel } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useBlockParts } from '../../editor/use-block-parts';
import { childOfSelection } from '../../editor/selection';
import { useEditorStyle } from '../../editor/use-editor-style';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { AccordionSetting } from './accordion-setting';
import { hiddenPanelsCss } from './editor-helpers';

const ALLOWED_BLOCKS = [ 'webora/tab' ];

const tabLabel = ( index ) =>
	/* translators: %d: number of the tab. */
	sprintf( __( 'Tab %d', 'webora-blocks' ), index );

const TEMPLATE = [ 1, 2, 3 ].map( ( index ) => [
	'webora/tab',
	{ title: tabLabel( index ) },
	[ [ 'webora/text' ] ],
] );

export default function Edit( props ) {
	const { attributes, setAttributes, clientId, name } = props;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const parts = useBlockParts( name );
	const tabs = useSelect(
		( select ) => select( 'core/block-editor' ).getBlocks( clientId ),
		[ clientId ]
	);
	const selectedTab = useSelect(
		( select ) => {
			const { getSelectedBlockClientId, getBlockParents } =
				select( 'core/block-editor' );
			const selected = getSelectedBlockClientId();
			return selected
				? childOfSelection(
						[ ...getBlockParents( selected ), selected ],
						clientId
					)
				: null;
		},
		[ clientId ]
	);
	const [ activeId, setActiveId ] = useState( null );
	useEffect( () => {
		if ( selectedTab ) {
			setActiveId( selectedTab );
		}
	}, [ selectedTab ] );
	const active =
		tabs.find( ( tab ) => tab.clientId === activeId ) ?? tabs[ 0 ];
	const hideRef = useEditorStyle(
		hiddenPanelsCss( clientId, active?.clientId ?? null )
	);
	const { insertBlock, updateBlockAttributes } =
		useDispatch( 'core/block-editor' );
	const blockProps = useBlockProps( {
		ref: useMergeRefs( [ styleRef, hideRef ] ),
	} );
	const { children, ...innerBlocksProps } = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED_BLOCKS,
		template: TEMPLATE,
		renderAppender: false,
	} );

	const addTab = () => {
		const block = createBlock(
			'webora/tab',
			{ title: tabLabel( tabs.length + 1 ) },
			[ createBlock( 'webora/text' ) ]
		);
		insertBlock( block, tabs.length, clientId, false );
		setActiveId( block.clientId );
	};

	return (
		<StyleProvider { ...providerProps }>
			<InspectorControls>
				<PanelBody title={ __( 'Tabs', 'webora-blocks' ) }>
					<AccordionSetting
						value={ attributes.accordionOn }
						onChange={ ( accordionOn ) =>
							setAttributes( { accordionOn } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			<ElementStyles parts={ parts }>
				<InspectorControls group="styles">
					<StylePanel
						title={ __( 'Spacing', 'webora-blocks' ) }
						props={ [ 'padding', 'margin' ] }
					/>
					<StatePanel
						title={ __( 'Color', 'webora-blocks' ) }
						props={ [ 'color', 'backgroundColor' ] }
					/>
					<StatePanel
						title={ __( 'Border', 'webora-blocks' ) }
						props={ [ 'border', 'borderRadius', 'boxShadow' ] }
					/>
				</InspectorControls>
			</ElementStyles>
			<div { ...innerBlocksProps }>
				<div className="wb-tabs__list" role="tablist">
					{ tabs.map( ( tab, index ) => (
						// The title field inside takes the keyboard; a click
						// elsewhere on the tab only shows its panel.
						// eslint-disable-next-line jsx-a11y/click-events-have-key-events
						<div
							key={ tab.clientId }
							role="tab"
							className="wb-tabs__tab"
							aria-selected={ tab === active }
							tabIndex={ -1 }
							onClick={ () => setActiveId( tab.clientId ) }
						>
							<PlainText
								value={ tab.attributes.title }
								placeholder={ tabLabel( index + 1 ) }
								aria-label={ __(
									'Tab title',
									'webora-blocks'
								) }
								onChange={ ( title ) =>
									updateBlockAttributes( tab.clientId, {
										title,
									} )
								}
							/>
						</div>
					) ) }
					<Button
						className="wb-tabs__add"
						icon={ plus }
						label={ __( 'Add tab', 'webora-blocks' ) }
						onClick={ addTab }
					/>
				</div>
				{ children }
			</div>
		</StyleProvider>
	);
}
