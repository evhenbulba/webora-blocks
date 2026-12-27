/**
 * WordPress dependencies
 */
import {
	AlignmentControl,
	BlockControls,
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { DeviceSwitcher, StylePanel, enumOptions } from '../../controls';
import { ColorInput, invalidHelp } from '../../controls/inputs';
import { StyleProvider, useWbStyle } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';

const MARGINS = {
	left: { left: '0', right: 'auto' },
	center: { left: 'auto', right: 'auto' },
	right: { left: 'auto', right: '0' },
};

export function marginForAlignment( alignment ) {
	return MARGINS[ alignment ];
}

export function alignmentFromMargin( margin ) {
	return Object.keys( MARGINS ).find(
		( key ) =>
			MARGINS[ key ].left === margin?.left &&
			MARGINS[ key ].right === margin?.right
	);
}

function DividerAlignment() {
	const { get, inherited, set } = useWbStyle();
	const margin = get( 'margin' ) ?? inherited( 'margin' );
	return (
		<BlockControls group="block">
			<AlignmentControl
				value={ alignmentFromMargin( margin ) }
				onChange={ ( alignment ) =>
					set( 'margin', {
						...( get( 'margin' ) ?? {} ),
						left: marginForAlignment( alignment )?.left,
						right: marginForAlignment( alignment )?.right,
					} )
				}
			/>
		</BlockControls>
	);
}

// Edits only the top side of `border`: the divider line.
function LinePanel() {
	const { get, set, effective } = useWbStyle();
	const border = get( 'border' ) ?? {};
	const top = border.top ?? {};
	// Fields show the line that applies (with the preset); edits go to the block.
	const shown = effective( 'border' )?.top ?? {};
	const update = ( part, value ) =>
		set( 'border', {
			...border,
			top: { ...top, [ part ]: value || undefined },
		} );
	return (
		<PanelBody title={ __( 'Line', 'webora-blocks' ) } initialOpen>
			<div className="wb-style-control__header">
				<span className="wb-style-control__label">
					{ __( 'Line', 'webora-blocks' ) }
				</span>
				<DeviceSwitcher />
			</div>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Line style', 'webora-blocks' ) }
				value={ shown.style ?? '' }
				options={ [
					{ value: '', label: __( 'Default', 'webora-blocks' ) },
					...enumOptions( [ 'solid', 'dashed', 'dotted', 'double' ] ),
				] }
				onChange={ ( value ) => update( 'style', value ) }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Line weight', 'webora-blocks' ) }
				value={ shown.width ?? '' }
				help={ invalidHelp( { type: 'length' }, shown.width ) }
				onChange={ ( value ) => update( 'width', value ) }
			/>
			<ColorInput
				label={ __( 'Line color', 'webora-blocks' ) }
				value={ shown.color }
				onChange={ ( value ) => update( 'color', value ) }
			/>
		</PanelBody>
	);
}

export default function Edit( props ) {
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( { ref: styleRef } );
	return (
		<StyleProvider { ...providerProps }>
			<DividerAlignment />
			<InspectorControls group="styles">
				<LinePanel />
				<StylePanel
					title={ __( 'Dimensions', 'webora-blocks' ) }
					props={ [ 'width', 'maxWidth' ] }
				/>
				<StylePanel
					title={ __( 'Spacing', 'webora-blocks' ) }
					props={ [ 'margin' ] }
				/>
			</InspectorControls>
			<hr { ...blockProps } />
		</StyleProvider>
	);
}
