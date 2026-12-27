/**
 * Mirrors Migrator::migrate() in PHP and also stamps the resulting version,
 * so the editor never writes current-version data under an older version.
 *
 * @param {Object} style      Raw wbStyle attribute.
 * @param {number} current    Current schema version.
 * @param {Object} migrations Functions keyed by the version they upgrade from.
 * @return {Object} Migrated attribute.
 */
export function migrate( style, current, migrations = {} ) {
	let version = Number.isInteger( style?.version ) ? style.version : 1;
	let result = style ?? {};
	while ( version < current && migrations[ version ] ) {
		result = migrations[ version ]( result );
		version++;
	}
	return result.version === version ? result : { ...result, version };
}
