<?php
/**
 * Plugin entry point.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Core;

use Webora\Blocks\Icons\IconRenderer;
use Webora\Blocks\Patterns\Library;
use Webora\Blocks\Rendering\Accordion;
use Webora\Blocks\Rendering\ContainerLink;
use Webora\Blocks\Rendering\Dynamic;
use Webora\Blocks\Rendering\FaqSchema;
use Webora\Blocks\Rendering\Lightbox;
use Webora\Blocks\Rendering\Loop;
use Webora\Blocks\Rendering\Renderer;
use Webora\Blocks\Rendering\Slider;
use Webora\Blocks\Rendering\Tabs;
use Webora\Blocks\StyleEngine\Schema;
use Webora\Blocks\StyleEngine\Stylesheet;

defined( 'ABSPATH' ) || exit;

/**
 * Owns the plugin services and wires them to WordPress hooks.
 */
final class Plugin {

	/**
	 * Singleton instance.
	 *
	 * @var Plugin|null
	 */
	private static $instance = null;

	/**
	 * Request stylesheet.
	 *
	 * @var Stylesheet|null
	 */
	private $stylesheet = null;

	/**
	 * Boots the plugin once. Services are created on init so that theme
	 * filters on the style schema are already registered.
	 */
	public static function boot(): void {
		if ( null !== self::$instance ) {
			return;
		}
		self::$instance = new self();
		add_action( 'init', array( self::$instance, 'init' ) );
		add_filter( 'block_categories_all', array( BlockRegistry::class, 'add_category' ) );
		$assets = new Assets();
		add_action( 'enqueue_block_editor_assets', array( $assets, 'enqueue_editor' ) );
		add_action( 'enqueue_block_editor_assets', array( $assets, 'enqueue_library' ) );
		add_action( 'enqueue_block_assets', array( EntranceAssets::class, 'enqueue_editor' ) );
		add_filter( 'wp_theme_json_data_theme', array( \Webora\Blocks\DesignSystem\ThemeJson::class, 'filter' ) );
		add_filter( 'wp_theme_json_data_user', array( \Webora\Blocks\DesignSystem\ThemeJson::class, 'filter_user' ) );
		add_action( 'rest_api_init', array( new \Webora\Blocks\DesignSystem\RestController(), 'register_routes' ) );
		add_action( 'rest_api_init', array( new \Webora\Blocks\StylePresets\RestController(), 'register_routes' ) );
		add_action( 'rest_api_init', array( new \Webora\Blocks\DesignTransfer\RestController(), 'register_routes' ) );
		add_action( 'rest_api_init', array( new \Webora\Blocks\Icons\RestController(), 'register_routes' ) );
		add_filter( 'render_block_context', array( Loop::class, 'slides_context' ), 10, 3 );
		// After the blocks and their stylesheets are registered on init.
		add_action( 'init', array( \Webora\Blocks\Rendering\BlockCss::class, 'register' ), 20 );
		$admin = new \Webora\Blocks\Admin\AdminPage();
		add_action( 'admin_menu', array( $admin, 'register_menu' ) );
		add_action( 'admin_enqueue_scripts', array( $admin, 'enqueue' ) );
	}

	/**
	 * Returns the booted instance.
	 */
	public static function instance(): ?self {
		return self::$instance;
	}

	/**
	 * Creates services, registers blocks and CSS output hooks.
	 */
	public function init(): void {
		if ( null === $this->stylesheet ) {
			$this->stylesheet = new Stylesheet( Schema::get(), Schema::base_styles() );
			add_action( 'wp_enqueue_scripts', array( $this->stylesheet, 'flush' ), 100 );
			add_action( 'wp_footer', array( $this->stylesheet, 'flush' ), 1 );
			add_action( 'wp_footer', array( FaqSchema::class, 'print' ) );
		}
		$renderer = new Renderer( $this->stylesheet );
		$renderer->add_decorator( 'webora/icon', array( IconRenderer::class, 'icon_block' ) );
		$renderer->add_decorator( 'webora/button', array( IconRenderer::class, 'button' ) );
		$renderer->add_decorator( 'webora/container', array( ContainerLink::class, 'decorate' ) );
		$renderer->add_decorator( 'webora/image', array( Lightbox::class, 'image' ) );
		$renderer->add_decorator( 'webora/gallery', array( Lightbox::class, 'gallery' ) );
		$renderer->add_decorator( 'webora/accordion', array( Accordion::class, 'accordion' ) );
		$renderer->add_decorator( 'webora/accordion-item', array( Accordion::class, 'item' ) );
		$renderer->add_decorator( 'webora/tabs', array( Tabs::class, 'render' ) );
		$renderer->add_decorator( 'webora/slider', array( Slider::class, 'render' ) );
		add_filter( 'excerpt_allowed_blocks', array( Dynamic::class, 'excerpt_blocks' ) );
		add_filter( 'excerpt_allowed_wrapper_blocks', array( Dynamic::class, 'excerpt_wrappers' ) );
		$registry = new BlockRegistry( $renderer );
		$registry->add_dynamic( 'webora/loop', array( new Loop( $renderer ), 'render' ) );
		$registry->register_core_blocks();
		Library::register();
	}

	/**
	 * Request stylesheet, available after init.
	 */
	public function stylesheet(): ?Stylesheet {
		return $this->stylesheet;
	}
}
