/**
 * WordPress dependencies
 */
import {
	Button,
	FormFileUpload,
	Notice,
	SearchControl,
	TextControl,
} from '@wordpress/components';
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';

/**
 * Internal dependencies
 */
import { deleteIcon, readText, renameIcon, uploadIcon } from './api';
import {
	CUSTOM_PREFIX,
	canManageCustomIcons,
	getCustomIcons,
	setCustomIcons,
	subscribeCustomIcons,
} from './custom-icons';
import { IconSvg } from './icon-svg';

function useCustomIcons() {
	const [ icons, setIcons ] = useState( getCustomIcons );
	useEffect( () => subscribeCustomIcons( setIcons ), [] );
	return icons;
}

/**
 * Custom icons of the site in the icon picker: choose one, and for users who
 * manage the design upload, rename and delete them.
 *
 * @param {Object}   props          Props.
 * @param {string}   props.value    Chosen icon name.
 * @param {Function} props.onChange Called with an icon name.
 * @param {Function} props.onClose  Closes the picker.
 */
export function CustomTab( { value, onChange, onClose } ) {
	const icons = useCustomIcons();
	const canManage = canManageCustomIcons();
	const [ query, setQuery ] = useState( '' );
	const [ error, setError ] = useState( null );
	const [ busy, setBusy ] = useState( false );
	const [ editing, setEditing ] = useState( null );

	const run = async ( request ) => {
		setBusy( true );
		setError( null );
		try {
			await request();
		} catch ( requestError ) {
			setError(
				requestError?.message ??
					__( 'Request failed.', 'webora-blocks' )
			);
		} finally {
			setBusy( false );
		}
	};

	const upload = ( file ) =>
		run( async () => {
			const icon = await uploadIcon(
				file.name.replace( /\.svg$/i, '' ),
				await readText( file )
			);
			setCustomIcons( [ ...getCustomIcons(), icon ] );
			onChange( CUSTOM_PREFIX + icon.slug );
			onClose();
		} );

	const rename = ( slug, label ) =>
		run( async () => {
			const icon = await renameIcon( slug, label );
			setCustomIcons(
				getCustomIcons().map( ( item ) =>
					item.slug === slug ? icon : item
				)
			);
			setEditing( null );
		} );

	const remove = ( icon ) => {
		// eslint-disable-next-line no-alert
		const sure = window.confirm(
			sprintf(
				/* translators: %s: icon name. */
				__(
					'Delete the icon "%s"? Blocks that use this icon will show no icon.',
					'webora-blocks'
				),
				icon.label
			)
		);
		if ( sure ) {
			run( async () => {
				await deleteIcon( icon.slug );
				setCustomIcons(
					getCustomIcons().filter(
						( item ) => item.slug !== icon.slug
					)
				);
			} );
		}
	};

	const needle = query.trim().toLowerCase();
	const shown = icons.filter( ( icon ) =>
		icon.label.toLowerCase().includes( needle )
	);

	return (
		<div className="wb-custom-icons">
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			{ canManage && (
				<FormFileUpload
					__next40pxDefaultSize
					accept=".svg,image/svg+xml"
					variant="secondary"
					disabled={ busy }
					onChange={ ( event ) => {
						const [ file ] = event.target.files ?? [];
						if ( file ) {
							upload( file );
						}
					} }
				>
					{ __( 'Upload SVG', 'webora-blocks' ) }
				</FormFileUpload>
			) }
			{ icons.length > 0 && (
				<SearchControl
					__nextHasNoMarginBottom
					label={ __( 'Search custom icons', 'webora-blocks' ) }
					value={ query }
					onChange={ setQuery }
				/>
			) }
			{ ! icons.length && (
				<p>{ __( 'No custom icons yet.', 'webora-blocks' ) }</p>
			) }
			<ul className="wb-custom-icons__list">
				{ shown.map( ( icon ) => (
					<li key={ icon.slug }>
						<Button
							label={ icon.label }
							showTooltip
							isPressed={ value === CUSTOM_PREFIX + icon.slug }
							onClick={ () => {
								onChange( CUSTOM_PREFIX + icon.slug );
								onClose();
							} }
						>
							<IconSvg icon={ { ...icon, custom: true } } />
						</Button>
						{ editing?.slug === icon.slug ? (
							<>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Icon name', 'webora-blocks' ) }
									value={ editing.label }
									onChange={ ( label ) =>
										setEditing( { ...editing, label } )
									}
								/>
								<Button
									variant="primary"
									disabled={ busy }
									onClick={ () =>
										rename( icon.slug, editing.label )
									}
								>
									{ __( 'Save', 'webora-blocks' ) }
								</Button>
							</>
						) : (
							<span>{ icon.label }</span>
						) }
						{ canManage && editing?.slug !== icon.slug && (
							<>
								<Button
									variant="link"
									disabled={ busy }
									label={ sprintf(
										/* translators: %s: icon name. */
										__( 'Rename %s', 'webora-blocks' ),
										icon.label
									) }
									onClick={ () => setEditing( icon ) }
								>
									{ __( 'Rename', 'webora-blocks' ) }
								</Button>
								<Button
									variant="link"
									isDestructive
									disabled={ busy }
									label={ sprintf(
										/* translators: %s: icon name. */
										__( 'Delete %s', 'webora-blocks' ),
										icon.label
									) }
									onClick={ () => remove( icon ) }
								>
									{ __( 'Delete', 'webora-blocks' ) }
								</Button>
							</>
						) }
					</li>
				) ) }
			</ul>
		</div>
	);
}
