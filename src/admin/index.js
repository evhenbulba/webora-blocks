/**
 * WordPress dependencies
 */
import { createRoot } from '@wordpress/element';

/**
 * Internal dependencies
 */
import { App } from './app';
import { PresetsApp } from './presets-app';
import { TransferApp } from './transfer-app';
import './admin.css';

function Screen( { name } ) {
	switch ( name ) {
		case 'style-presets':
			return (
				<PresetsApp
					blocks={ window.weboraBlocksStylePresets?.blocks ?? {} }
				/>
			);
		case 'import-export': {
			const data = window.weboraBlocksTransfer ?? {};
			return (
				<TransferApp
					counts={ data.counts ?? { tokens: 0, presets: 0 } }
					host={ data.host ?? '' }
					blocks={ data.blocks ?? {} }
				/>
			);
		}
	}
	return (
		<App
			initial={ window.weboraBlocksDesignTokens }
			breakpoints={ window.weboraBlocksBreakpoints }
		/>
	);
}

const container = document.getElementById( 'webora-blocks-admin' );
if ( container ) {
	createRoot( container ).render(
		<Screen name={ container.dataset.screen } />
	);
}
