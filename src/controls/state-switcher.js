/**
 * WordPress dependencies
 */
import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../editor/style-context';

const LABELS = {
	normal: __( 'Normal', 'webora-blocks' ),
	hover: __( 'Hover', 'webora-blocks' ),
	focus: __( 'Focus', 'webora-blocks' ),
	open: __( 'Open', 'webora-blocks' ),
	active: __( 'Active', 'webora-blocks' ),
};

export function StateSwitcher( { value, onChange } ) {
	const { states: available } = useWbStyle();
	const states = [ 'normal', ...available ];
	return (
		<div
			className="wb-state-switcher"
			role="group"
			aria-label={ __( 'State', 'webora-blocks' ) }
		>
			{ states.map( ( name ) => (
				<Button
					key={ name }
					variant={ value === name ? 'primary' : 'tertiary' }
					size="small"
					isPressed={ value === name }
					onClick={ () => onChange( name ) }
				>
					{ LABELS[ name ] ?? name }
				</Button>
			) ) }
		</div>
	);
}
