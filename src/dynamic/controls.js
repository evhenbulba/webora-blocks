/**
 * WordPress dependencies
 */
import { BlockControls, InspectorControls } from '@wordpress/block-editor';
import { ToolbarButton } from '@wordpress/components';
import { useRegistry } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { DynamicDataPanel } from './panel';
import { FIELDS } from './sources';
import { resolveValue, staticAttributes } from './use-dynamic-value';

export function DynamicControls( props ) {
	const { name, attributes, setAttributes, context } = props;
	const registry = useRegistry();
	const dynamic = attributes.wbDynamic ?? {};
	const fields = Object.keys( FIELDS[ name ] ).filter(
		( field ) => dynamic[ field ]
	);

	const disconnect = () =>
		setAttributes(
			staticAttributes(
				name,
				Object.fromEntries(
					fields.map( ( field ) => [
						field,
						resolveValue(
							registry.select,
							dynamic[ field ],
							context,
							attributes.sizeSlug
						),
					] )
				)
			)
		);

	return (
		<>
			{ fields.length > 0 && (
				<BlockControls group="other">
					<ToolbarButton
						label={ __(
							'Disconnect dynamic data',
							'webora-blocks'
						) }
						onClick={ disconnect }
					>
						{ __( 'Disconnect', 'webora-blocks' ) }
					</ToolbarButton>
				</BlockControls>
			) }
			<InspectorControls>
				<DynamicDataPanel { ...props } />
			</InspectorControls>
		</>
	);
}
