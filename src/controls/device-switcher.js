/**
 * WordPress dependencies
 */
import { Button } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { desktop, tablet, mobile } from '@wordpress/icons';

/**
 * Internal dependencies
 */
import { useWbStyle } from '../editor/style-context';

const DEVICES = [
	{ name: 'desktop', icon: desktop, label: __( 'Desktop', 'webora-blocks' ) },
	{ name: 'tablet', icon: tablet, label: __( 'Tablet', 'webora-blocks' ) },
	{ name: 'mobile', icon: mobile, label: __( 'Mobile', 'webora-blocks' ) },
];

export function DeviceSwitcher() {
	const { device, setDevice } = useWbStyle();
	return (
		<div
			className="wb-device-switcher"
			role="group"
			aria-label={ __( 'Device', 'webora-blocks' ) }
		>
			{ DEVICES.map( ( item ) => (
				<Button
					key={ item.name }
					icon={ item.icon }
					label={ item.label }
					size="small"
					isPressed={ device === item.name }
					onClick={ () => setDevice( item.name ) }
				/>
			) ) }
		</div>
	);
}
