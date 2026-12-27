<?php
/**
 * wbStyle schema migrations.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\StyleEngine;

defined( 'ABSPATH' ) || exit;

/**
 * Upgrades stored wbStyle attributes to the current schema version.
 * Rules for writing migrations: docs/migrations.md.
 */
final class Migrator {

	/**
	 * Current schema version.
	 *
	 * @var int
	 */
	private $current;

	/**
	 * Migrations keyed by the version they upgrade from.
	 *
	 * @var array<int, callable>
	 */
	private $migrations;

	/**
	 * Constructor.
	 *
	 * @param int   $current    Current schema version.
	 * @param array $migrations Callables keyed by source version.
	 */
	public function __construct( int $current, array $migrations = array() ) {
		$this->current    = $current;
		$this->migrations = $migrations;
	}

	/**
	 * Migrates a raw wbStyle attribute.
	 *
	 * @param array $style Raw attribute.
	 */
	public function migrate( array $style ): array {
		$version = isset( $style['version'] ) && is_int( $style['version'] ) ? $style['version'] : 1;
		while ( $version < $this->current && isset( $this->migrations[ $version ] ) ) {
			$style            = call_user_func( $this->migrations[ $version ], $style );
			$style['version'] = ++$version;
		}
		return $style;
	}
}
