/**
 * WordPress dependencies
 */
import { BaseControl, Button } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { IconPicker } from './icon-picker';
import { IconPreview } from './icon-svg';

export function IconControl( { label, value, onChange, allowRemove = true } ) {
	const [ isOpen, setIsOpen ] = useState( false );
	return (
		<BaseControl
			__nextHasNoMarginBottom
			label={ label }
			id="wb-icon-control"
		>
			<div className="wb-icon-control">
				{ value && <IconPreview name={ value } /> }
				<Button variant="secondary" onClick={ () => setIsOpen( true ) }>
					{ value
						? __( 'Replace icon', 'webora-blocks' )
						: __( 'Choose icon', 'webora-blocks' ) }
				</Button>
				{ value && allowRemove && (
					<Button
						variant="link"
						isDestructive
						onClick={ () => onChange( undefined ) }
					>
						{ __( 'Remove', 'webora-blocks' ) }
					</Button>
				) }
			</div>
			{ isOpen && (
				<IconPicker
					value={ value }
					onChange={ onChange }
					onClose={ () => setIsOpen( false ) }
				/>
			) }
		</BaseControl>
	);
}
