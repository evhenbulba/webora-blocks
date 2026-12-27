<?php
/**
 * Removes plugin data when the plugin is deleted.
 *
 * @package WeboraBlocks
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

delete_option( 'webora_blocks_design_tokens' );
delete_option( 'webora_blocks_style_presets' );
delete_option( 'webora_blocks_breakpoints' );
delete_option( 'webora_blocks_custom_icons' );
