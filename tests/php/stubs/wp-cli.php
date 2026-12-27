<?php
/**
 * Stand-ins for the WP-CLI API used by DesignTransfer\Cli: WP-CLI is not
 * loaded in PHPUnit. Output is collected in WP_CLI::$output.
 *
 * @package WeboraBlocks
 */

// phpcs:ignoreFile -- Test doubles named and shaped like WP-CLI.

namespace WP_CLI {
	class ExitException extends \Exception {}
}

namespace WP_CLI\Utils {
	function format_items( $format, $items, $fields ) {
		\WP_CLI::$output[] = array( 'table', $items, $fields );
	}
}

namespace {
	class WP_CLI {
		/** @var array[] Calls in order: array( type, message ). */
		public static $output = array();

		/** @var bool Answer to confirm(). */
		public static $confirm = true;

		public static function reset() {
			self::$output  = array();
			self::$confirm = true;
		}

		public static function line( $message = '' ) {
			self::$output[] = array( 'line', $message );
		}

		public static function log( $message ) {
			self::$output[] = array( 'log', $message );
		}

		public static function success( $message ) {
			self::$output[] = array( 'success', $message );
		}

		public static function warning( $message ) {
			self::$output[] = array( 'warning', $message );
		}

		public static function error( $message ) {
			self::$output[] = array( 'error', $message );
			throw new \WP_CLI\ExitException( $message );
		}

		public static function confirm( $question ) {
			self::$output[] = array( 'confirm', $question );
			if ( ! self::$confirm ) {
				throw new \WP_CLI\ExitException( 'Not confirmed.' );
			}
		}

		public static function add_command( $name, $callable ) {}
	}
}
