/**
 * WordPress dependencies
 */
import {
	Button,
	Modal,
	SearchControl,
	Spinner,
	TabPanel,
} from '@wordpress/components';
import { useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { CUSTOM_PREFIX } from './custom-icons';
import { CustomTab } from './custom-tab';
import { IconSvg } from './icon-svg';
import { searchIcons, useIcons } from './load-icons';

const TABS = [
	{ name: 'lucide', title: __( 'Lucide', 'webora-blocks' ) },
	{ name: 'custom', title: __( 'Custom', 'webora-blocks' ) },
];

function LucideTab( { value, onChange, onClose } ) {
	const all = useIcons();
	const icons = useMemo(
		() =>
			all &&
			Object.fromEntries(
				Object.entries( all ).filter( ( [ , icon ] ) => ! icon.custom )
			),
		[ all ]
	);
	const [ query, setQuery ] = useState( '' );
	const { names, total } = useMemo(
		() => ( icons ? searchIcons( icons, query ) : { names: [], total: 0 } ),
		[ icons, query ]
	);

	return (
		<>
			<SearchControl
				__nextHasNoMarginBottom
				label={ __( 'Search icons', 'webora-blocks' ) }
				value={ query }
				onChange={ setQuery }
			/>
			{ ! icons && <Spinner /> }
			{ icons && ! Object.keys( icons ).length && (
				<p role="alert">
					{ __( 'Icons could not be loaded.', 'webora-blocks' ) }
				</p>
			) }
			<div className="wb-icon-grid">
				{ names.map( ( name ) => (
					<Button
						key={ name }
						label={ name }
						showTooltip
						isPressed={ name === value }
						onClick={ () => {
							onChange( name );
							onClose();
						} }
					>
						<IconSvg nodes={ icons[ name ].nodes } />
					</Button>
				) ) }
			</div>
			{ total > names.length && (
				<p>
					{ sprintf(
						/* translators: 1: shown icons, 2: matching icons. */
						__(
							'Showing %1$d of %2$d icons. Refine your search.',
							'webora-blocks'
						),
						names.length,
						total
					) }
				</p>
			) }
		</>
	);
}

export function IconPicker( { value, onChange, onClose } ) {
	return (
		<Modal
			title={ __( 'Choose icon', 'webora-blocks' ) }
			onRequestClose={ onClose }
			className="wb-icon-picker"
		>
			<TabPanel
				tabs={ TABS }
				initialTabName={
					value?.startsWith( CUSTOM_PREFIX ) ? 'custom' : 'lucide'
				}
			>
				{ ( tab ) =>
					tab.name === 'custom' ? (
						<CustomTab
							value={ value }
							onChange={ onChange }
							onClose={ onClose }
						/>
					) : (
						<LucideTab
							value={ value }
							onChange={ onChange }
							onClose={ onClose }
						/>
					)
				}
			</TabPanel>
		</Modal>
	);
}
