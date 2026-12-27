/**
 * WordPress dependencies
 */
import { Button, Notice, TextControl } from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { saveBreakpoints } from './api';

const DEVICES = [ 'tablet', 'mobile' ];

/**
 * Error message of a value outside its range, or null.
 *
 * @param {string}   value Field value.
 * @param {number[]} range Smallest and largest width.
 * @return {string|null} Message.
 */
function rangeError( value, [ min, max ] ) {
	const number = Number( value );
	return /^\d+$/.test( String( value ) ) && number >= min && number <= max
		? null
		: sprintf(
				/* translators: 1: smallest width, 2: largest width. */
				__( 'Use a whole number from %1$d to %2$d.', 'webora-blocks' ),
				min,
				max
			);
}

/**
 * Breakpoints tab of the Design System screen, saved on its own.
 *
 * @param {Object} props         Props.
 * @param {Object} props.initial { tablet, mobile, revision, defaults, ranges }.
 */
export function BreakpointsPanel( { initial } ) {
	const { defaults, ranges } = initial;
	const [ saved, setSaved ] = useState( initial );
	const [ values, setValues ] = useState( {
		tablet: String( initial.tablet ),
		mobile: String( initial.mobile ),
	} );
	const [ notice, setNotice ] = useState( null );
	const [ busy, setBusy ] = useState( false );

	const errors = Object.fromEntries(
		DEVICES.map( ( device ) => [
			device,
			rangeError( values[ device ], ranges[ device ] ),
		] )
	);
	const valid = ! errors.tablet && ! errors.mobile;
	const dirty = DEVICES.some(
		( device ) => String( saved[ device ] ) !== values[ device ]
	);
	const tablet = Number( values.tablet );
	const mobile = Number( values.mobile );

	const save = async () => {
		setBusy( true );
		try {
			const result = await saveBreakpoints(
				{ tablet, mobile },
				saved.revision
			);
			setSaved( result );
			setNotice( {
				status: 'success',
				message: __(
					'Breakpoints saved. Pages use the new widths right away; open editors need a reload.',
					'webora-blocks'
				),
			} );
		} catch ( error ) {
			setNotice( {
				status: 'error',
				message:
					error?.code === 'webora_breakpoints_stale'
						? __(
								'Breakpoints were changed in another window. Reload the page.',
								'webora-blocks'
							)
						: ( error?.message ??
							__( 'Saving failed.', 'webora-blocks' ) ),
			} );
		}
		setBusy( false );
	};

	const field = ( device, label ) => (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			type="number"
			label={ label }
			min={ ranges[ device ][ 0 ] }
			max={ ranges[ device ][ 1 ] }
			value={ values[ device ] }
			help={
				errors[ device ] ??
				sprintf(
					/* translators: 1: smallest width, 2: largest width. */
					__( 'From %1$d to %2$d px.', 'webora-blocks' ),
					ranges[ device ][ 0 ],
					ranges[ device ][ 1 ]
				)
			}
			onChange={ ( value ) =>
				setValues( { ...values, [ device ]: value } )
			}
		/>
	);

	return (
		<div className="wb:flex wb:max-w-md wb:flex-col wb:gap-4 wb:py-4">
			<p>
				{ __(
					'Tablet and phone styles of Webora blocks apply up to these widths.',
					'webora-blocks'
				) }
			</p>
			{ notice && (
				<Notice
					status={ notice.status }
					onRemove={ () => setNotice( null ) }
				>
					{ notice.message }
				</Notice>
			) }
			{ field( 'tablet', __( 'Tablet — up to (px)', 'webora-blocks' ) ) }
			{ field( 'mobile', __( 'Phone — up to (px)', 'webora-blocks' ) ) }
			{ valid && (
				<p>
					{ sprintf(
						/* translators: 1: first desktop width, 2: first tablet width, 3: last tablet width, 4: last phone width. */
						__(
							'Desktop: from %1$dpx · Tablet: %2$d–%3$dpx · Phone: up to %4$dpx',
							'webora-blocks'
						),
						tablet + 1,
						mobile + 1,
						tablet,
						mobile
					) }
				</p>
			) }
			<div className="wb:flex wb:gap-2">
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ ! dirty || ! valid || busy }
					onClick={ save }
				>
					{ __( 'Save breakpoints', 'webora-blocks' ) }
				</Button>
				<Button
					variant="secondary"
					disabled={ busy }
					onClick={ () =>
						setValues( {
							tablet: String( defaults.tablet ),
							mobile: String( defaults.mobile ),
						} )
					}
				>
					{ __( 'Reset to defaults', 'webora-blocks' ) }
				</Button>
			</div>
		</div>
	);
}
