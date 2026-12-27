<?php
/**
 * FAQPage structured data of accordions.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

defined( 'ABSPATH' ) || exit;

/**
 * Collects questions and answers of accordions with FAQ schema during a
 * request and prints one FAQPage JSON-LD script in the footer.
 */
final class FaqSchema {

	/**
	 * Markup allowed in answers: the tags search engines accept.
	 */
	const ALLOWED = array(
		'h1'     => array(),
		'h2'     => array(),
		'h3'     => array(),
		'h4'     => array(),
		'h5'     => array(),
		'h6'     => array(),
		'br'     => array(),
		'ol'     => array(),
		'ul'     => array(),
		'li'     => array(),
		'a'      => array( 'href' => true ),
		'p'      => array(),
		'div'    => array(),
		'b'      => array(),
		'strong' => array(),
		'i'      => array(),
		'em'     => array(),
	);

	/**
	 * Questions collected during the request.
	 *
	 * @var array[]
	 */
	private static $items = array();

	/**
	 * Adds a question; empty questions or answers are skipped.
	 *
	 * @param string $question Question markup.
	 * @param string $answer   Answer markup.
	 */
	public static function add( string $question, string $answer ): void {
		$question = trim( html_entity_decode( wp_strip_all_tags( $question ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
		// Before WordPress 7.2 wp_kses() removes only the tags and leaves the code as text.
		$answer = (string) preg_replace( '@<(script|style)[^>]*?>.*?</\\1>@si', '', $answer );
		$answer = trim( wp_kses( $answer, self::ALLOWED ) );
		if ( '' === $question || '' === trim( wp_strip_all_tags( $answer ) ) ) {
			return;
		}
		self::$items[] = array(
			'@type'          => 'Question',
			'name'           => $question,
			'acceptedAnswer' => array(
				'@type' => 'Answer',
				'text'  => $answer,
			),
		);
	}

	/**
	 * FAQPage data, or null when there is nothing to print.
	 */
	public static function data(): ?array {
		if ( ! self::$items ) {
			return null;
		}
		/**
		 * Filters the FAQPage data of Webora accordions before it is printed.
		 *
		 * @param array|null $data FAQPage data; null prints nothing (for SEO plugins that print their own).
		 */
		$data = apply_filters(
			'webora_blocks_faq_schema',
			array(
				'@context'   => 'https://schema.org',
				'@type'      => 'FAQPage',
				'mainEntity' => self::$items,
			)
		);
		return is_array( $data ) ? $data : null;
	}

	/**
	 * Prints the JSON-LD script on singular pages, so archives never mix the
	 * questions of several posts. Hooked to wp_footer.
	 */
	public static function print(): void {
		$data = is_singular() ? self::data() : null;
		if ( null === $data ) {
			return;
		}
		// JSON_HEX_TAG keeps "</script>" in the data from closing the tag.
		wp_print_inline_script_tag(
			(string) wp_json_encode( $data, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ),
			array( 'type' => 'application/ld+json' )
		);
	}

	/**
	 * Forgets collected questions (tests).
	 */
	public static function reset(): void {
		self::$items = array();
	}
}
