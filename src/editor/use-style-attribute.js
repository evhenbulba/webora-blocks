/**
 * WordPress dependencies
 */
import { useCallback, useEffect, useMemo } from '@wordpress/element';

/**
 * Internal dependencies
 */
import { getSchema, migrate } from '../style-engine';
import { MIGRATIONS } from '../style-engine/migrations';

/**
 * Migrated wbStyle attribute for editing. When the stored attribute is older
 * than the schema, the migrated value is written back so the next save keeps it.
 *
 * @param {Object}   wbStyle       Stored attribute.
 * @param {Function} setAttributes Block setAttributes.
 * @param {Object}   migrations    Migrations keyed by source version.
 * @return {Array} [ migrated wbStyle, onChange( nextWbStyle ) ].
 */
export function useStyleAttribute(
	wbStyle,
	setAttributes,
	migrations = MIGRATIONS
) {
	const { version } = getSchema();
	const migrated = useMemo(
		() => migrate( wbStyle ?? {}, version, migrations ),
		[ wbStyle, version, migrations ]
	);
	const storedVersion = Number.isInteger( wbStyle?.version )
		? wbStyle.version
		: 1;

	useEffect( () => {
		if ( migrated.version > storedVersion ) {
			setAttributes( { wbStyle: migrated } );
		}
	}, [ migrated, storedVersion, setAttributes ] );

	const onChange = useCallback(
		( next ) => setAttributes( { wbStyle: next } ),
		[ setAttributes ]
	);
	return [ migrated, onChange ];
}
