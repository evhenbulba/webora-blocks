/**
 * WordPress dependencies
 */
import {
	BlockControls,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { LinkToolbar, TextInspector } from '../../controls';
import { StyleProvider } from '../../editor/style-context';
import { useWeboraBlock } from '../../editor/use-webora-block';
import { DynamicText, useDynamicField } from '../../dynamic/use-dynamic-value';
import { IconControl, IconPreview } from '../../icons';
import { buttonClassName, resolveSize } from './constants';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const { text, url, linkTarget, rel, size, icon, iconPosition } = attributes;
	const { styleRef, providerProps } = useWeboraBlock( props );
	const blockProps = useBlockProps( {
		ref: styleRef,
		className: buttonClassName( size ),
	} );
	const iconElement = icon && <IconPreview name={ icon } />;
	const dynamicText = useDynamicField( props, 'text' );

	return (
		<StyleProvider { ...providerProps }>
			{ ! attributes.wbDynamic?.url && (
				<BlockControls group="block">
					<LinkToolbar
						url={ url }
						linkTarget={ linkTarget }
						rel={ rel }
						onChange={ setAttributes }
					/>
				</BlockControls>
			) }
			<TextInspector
				effects
				settings={
					<PanelBody title={ __( 'Settings', 'webora-blocks' ) }>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Size', 'webora-blocks' ) }
							value={ resolveSize( size ) }
							options={ [
								{
									value: 'small',
									label: __( 'Small', 'webora-blocks' ),
								},
								{
									value: 'medium',
									label: __( 'Medium', 'webora-blocks' ),
								},
								{
									value: 'large',
									label: __( 'Large', 'webora-blocks' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { size: next } )
							}
						/>
						<IconControl
							label={ __( 'Icon', 'webora-blocks' ) }
							value={ icon }
							onChange={ ( next ) =>
								setAttributes( { icon: next } )
							}
						/>
						{ icon && (
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Icon position', 'webora-blocks' ) }
								value={ iconPosition }
								options={ [
									{
										value: 'before',
										label: __(
											'Before text',
											'webora-blocks'
										),
									},
									{
										value: 'after',
										label: __(
											'After text',
											'webora-blocks'
										),
									},
								] }
								onChange={ ( next ) =>
									setAttributes( { iconPosition: next } )
								}
							/>
						) }
					</PanelBody>
				}
			/>
			<div { ...blockProps }>
				{ iconPosition === 'before' && iconElement }
				{ dynamicText ? (
					<span>
						<DynamicText field={ dynamicText } />
					</span>
				) : (
					<RichText
						identifier="text"
						tagName="span"
						value={ text }
						onChange={ ( value ) =>
							setAttributes( { text: value } )
						}
						allowedFormats={ [ 'core/bold', 'core/italic' ] }
						withoutInteractiveFormatting
						placeholder={ __( 'Add text…', 'webora-blocks' ) }
					/>
				) }
				{ iconPosition !== 'before' && iconElement }
			</div>
		</StyleProvider>
	);
}
