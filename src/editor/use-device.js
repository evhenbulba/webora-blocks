/**
 * WordPress dependencies
 */
import { useDispatch, useSelect } from '@wordpress/data';

const FROM_PREVIEW = { Desktop: 'desktop', Tablet: 'tablet', Mobile: 'mobile' };
const TO_PREVIEW = { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };

/**
 * Current responsive device, kept in sync with the editor preview device.
 *
 * @return {Array} [ device, setDevice ].
 */
export function useDevice() {
	const previewDevice = useSelect(
		( select ) => select( 'core/editor' )?.getDeviceType?.() ?? 'Desktop',
		[]
	);
	const editorDispatch = useDispatch( 'core/editor' );
	const setDevice = ( device ) =>
		editorDispatch?.setDeviceType?.( TO_PREVIEW[ device ] );
	return [ FROM_PREVIEW[ previewDevice ] ?? 'desktop', setDevice ];
}
