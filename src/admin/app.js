/**
 * WordPress dependencies
 */
import { Button, Notice, TabPanel } from '@wordpress/components';
import { useEffect, useReducer, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { saveTokens } from './api';
import { BreakpointsPanel } from './breakpoints-panel';
import { initialState, isDirty, reducer } from './state';
import { TokenSection } from './token-section';

const TABS = [
	{ name: 'colors', title: __( 'Colors', 'webora-blocks' ) },
	{ name: 'gradients', title: __( 'Gradients', 'webora-blocks' ) },
	{ name: 'fontSizes', title: __( 'Font sizes', 'webora-blocks' ) },
	{ name: 'spacing', title: __( 'Spacing', 'webora-blocks' ) },
	{ name: 'shadows', title: __( 'Shadows', 'webora-blocks' ) },
	{ name: 'breakpoints', title: __( 'Breakpoints', 'webora-blocks' ) },
];

export function App( { initial, breakpoints } ) {
	const [ state, dispatch ] = useReducer( reducer, initial, initialState );
	// Breakpoints are saved on their own; the token Save button is hidden there.
	const [ tab, setTab ] = useState( TABS[ 0 ].name );
	const dirty = isDirty( state );
	const saving = state.status === 'saving';

	useEffect( () => {
		const warn = ( event ) => {
			if ( dirty ) {
				event.preventDefault();
				event.returnValue = '';
			}
		};
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ dirty ] );

	const save = async () => {
		if ( saving ) {
			return;
		}
		dispatch( { type: 'saving' } );
		try {
			const result = await saveTokens( state.tokens, state.revision );
			dispatch( {
				type: 'saved',
				tokens: result.tokens,
				revision: result.revision,
				message: __( 'Design tokens saved.', 'webora-blocks' ),
			} );
		} catch ( error ) {
			dispatch( {
				type: 'failed',
				conflict: error?.code === 'webora_tokens_conflict',
				errors: error?.data?.errors,
				message:
					error?.message ?? __( 'Saving failed.', 'webora-blocks' ),
			} );
		}
	};

	return (
		<div className="wb:flex wb:max-w-5xl wb:flex-col wb:gap-4">
			<h1>{ __( 'Design System', 'webora-blocks' ) }</h1>
			<p>
				{ __(
					'Tokens are added to the theme presets with the "webora-" prefix and appear in color, size and spacing controls of every block. Theme presets are not changed.',
					'webora-blocks'
				) }
			</p>
			{ state.notice && (
				<Notice
					status={ state.notice.status }
					onRemove={ () => dispatch( { type: 'dismiss' } ) }
					actions={
						state.status === 'conflict'
							? [
									{
										label: __( 'Reload', 'webora-blocks' ),
										onClick: () => window.location.reload(),
									},
								]
							: []
					}
				>
					{ state.notice.message }
				</Notice>
			) }
			<TabPanel tabs={ TABS } onSelect={ setTab }>
				{ ( current ) =>
					current.name === 'breakpoints' ? (
						<BreakpointsPanel initial={ breakpoints } />
					) : (
						<TokenSection
							type={ current.name }
							tokens={ state.tokens[ current.name ] }
							errors={ state.errors }
							dispatch={ dispatch }
						/>
					)
				}
			</TabPanel>
			<div
				hidden={ tab === 'breakpoints' }
				className="wb:sticky wb:bottom-0 wb:flex wb:gap-2 wb:border-t wb:border-gray-200 wb:bg-white wb:py-3"
			>
				<Button
					variant="primary"
					isBusy={ saving }
					disabled={ ! dirty || saving }
					onClick={ save }
				>
					{ __( 'Save changes', 'webora-blocks' ) }
				</Button>
			</div>
		</div>
	);
}
