<?php
/**
 * Dynamic data of Webora blocks.
 *
 * @package WeboraBlocks
 */

namespace Webora\Blocks\Rendering;

defined( 'ABSPATH' ) || exit;

/**
 * Puts data of the current post (wbDynamic) into a block before it gets its
 * style class and decorators, so they work with the final markup. The post is
 * the one of the block context (Loop Builder) or the current post.
 */
final class Dynamic {

	const FIELDS = array(
		'webora/heading'   => array( 'content' => 'text' ),
		'webora/text'      => array( 'content' => 'text' ),
		'webora/button'    => array(
			'text' => 'text',
			'url'  => 'url',
		),
		'webora/image'     => array(
			'image' => 'image',
			'url'   => 'url',
		),
		'webora/container' => array( 'url' => 'url' ),
	);

	const SOURCES = array(
		'text'  => array( 'post-title', 'post-excerpt', 'post-date', 'author-name', 'post-terms', 'comments-count', 'post-meta' ),
		'url'   => array( 'post-permalink', 'author-archive', 'post-meta' ),
		'image' => array( 'featured-image' ),
	);

	const EXCERPT_MAX = 100;

	/**
	 * Applies the dynamic fields of a block.
	 *
	 * @param string         $block_name Block name.
	 * @param array          $attributes Block attributes.
	 * @param string         $content    Saved markup.
	 * @param \WP_Block|null $block      Block instance.
	 * @return array|null [ attributes, content ], or null when the block is hidden.
	 */
	public static function apply( string $block_name, array $attributes, string $content, ?\WP_Block $block ): ?array {
		$config = isset( $attributes['wbDynamic'] ) && is_array( $attributes['wbDynamic'] ) ? $attributes['wbDynamic'] : array();
		if ( empty( $config ) || ! isset( self::FIELDS[ $block_name ] ) ) {
			return array( $attributes, $content );
		}
		$post = self::post( $block );
		foreach ( self::FIELDS[ $block_name ] as $field => $type ) {
			$source = isset( $config[ $field ] ) && is_array( $config[ $field ] ) ? $config[ $field ] : array();
			if ( ! in_array( $source['source'] ?? '', self::SOURCES[ $type ], true ) ) {
				continue;
			}
			if ( 'image' === $type ) {
				$image = $post ? self::image( $post, $attributes ) : null;
				if ( null === $image ) {
					return null;
				}
				$content = self::set_image( $content, $image, $attributes );
				continue;
			}
			$value = $post ? self::value( $type, $source, $post ) : '';
			if ( 'text' === $type ) {
				if ( '' === $value ) {
					return null;
				}
				$content = self::set_inner( $content, $value );
				continue;
			}
			$url = '' === $value ? '' : esc_url_raw( $value, Renderer::PROTOCOLS );
			if ( 'webora/container' === $block_name ) {
				$attributes['url'] = $url;
			} elseif ( 'webora/button' === $block_name ) {
				$content = self::set_root_href( $content, $url );
			} else {
				$content = self::set_image_link( $content, $url );
			}
		}
		return array( $attributes, $content );
	}

	/**
	 * Excerpts of posts written in Webora blocks keep their text.
	 *
	 * @param array $blocks Block names allowed in generated excerpts.
	 */
	public static function excerpt_blocks( array $blocks ): array {
		return array_merge( $blocks, array( 'webora/heading', 'webora/text' ) );
	}

	/**
	 * Containers are looked into when generating excerpts.
	 *
	 * @param array $blocks Wrapper block names.
	 */
	public static function excerpt_wrappers( array $blocks ): array {
		return array_merge( $blocks, array( 'webora/container' ) );
	}

	/**
	 * Post of the block context, otherwise the current post; null when the
	 * visitor may not read it.
	 *
	 * @param \WP_Block|null $block Block instance.
	 */
	private static function post( ?\WP_Block $block ): ?\WP_Post {
		$id   = $block && isset( $block->context['postId'] ) ? (int) $block->context['postId'] : (int) get_the_ID();
		$post = $id > 0 ? get_post( $id ) : null;
		if ( ! $post instanceof \WP_Post ) {
			return null;
		}
		if ( 'publish' !== $post->post_status && ! current_user_can( 'read_post', $post->ID ) ) {
			return null;
		}
		return $post;
	}

	/**
	 * Text (escaped HTML) or address (raw) of a source.
	 *
	 * @param string   $type   Field type: text or url.
	 * @param array    $source Source settings.
	 * @param \WP_Post $post   Post.
	 */
	private static function value( string $type, array $source, \WP_Post $post ): string {
		switch ( $source['source'] ) {
			case 'post-title':
				return wp_kses_post( get_the_title( $post ) );
			case 'post-excerpt':
				$text   = html_entity_decode( trim( wp_strip_all_tags( get_the_excerpt( $post ) ) ), ENT_QUOTES, 'UTF-8' );
				$length = min( self::EXCERPT_MAX, max( 0, (int) ( $source['length'] ?? 0 ) ) );
				return esc_html( $length > 0 ? wp_trim_words( $text, $length, '…' ) : $text );
			case 'post-date':
				$format = isset( $source['format'] ) && is_string( $source['format'] ) ? sanitize_text_field( $source['format'] ) : '';
				$date   = empty( $source['modified'] ) ? get_the_date( $format, $post ) : get_the_modified_date( $format, $post );
				return esc_html( (string) $date );
			case 'author-name':
				return esc_html( (string) get_the_author_meta( 'display_name', (int) $post->post_author ) );
			case 'post-terms':
				$taxonomy = isset( $source['taxonomy'] ) && is_string( $source['taxonomy'] ) ? $source['taxonomy'] : '';
				if ( ! taxonomy_exists( $taxonomy ) || ! is_object_in_taxonomy( $post->post_type, $taxonomy ) || ! is_taxonomy_viewable( $taxonomy ) ) {
					return '';
				}
				$terms = get_the_terms( $post, $taxonomy );
				return is_array( $terms ) ? esc_html( implode( ', ', wp_list_pluck( $terms, 'name' ) ) ) : '';
			case 'comments-count':
				return esc_html( (string) get_comments_number( $post ) );
			case 'post-meta':
				$key = isset( $source['key'] ) && is_string( $source['key'] ) ? $source['key'] : '';
				if ( ! self::is_public_meta( $key, $post->post_type ) ) {
					return '';
				}
				$meta = get_post_meta( $post->ID, $key, true );
				if ( ! is_scalar( $meta ) ) {
					return '';
				}
				return 'url' === $type ? (string) $meta : esc_html( (string) $meta );
			case 'post-permalink':
				return (string) get_permalink( $post );
			case 'author-archive':
				return get_author_posts_url( (int) $post->post_author );
		}
		return '';
	}

	/**
	 * Only meta registered for the REST API and not protected (no leading
	 * underscore) is printed: it is public data already.
	 *
	 * @param string $key       Meta key.
	 * @param string $post_type Post type.
	 */
	private static function is_public_meta( string $key, string $post_type ): bool {
		if ( '' === $key || is_protected_meta( $key, 'post' ) ) {
			return false;
		}
		$keys = array_merge( get_registered_meta_keys( 'post' ), get_registered_meta_keys( 'post', $post_type ) );
		return ! empty( $keys[ $key ]['show_in_rest'] );
	}

	/**
	 * Featured image of the post at the size of the block.
	 *
	 * @param \WP_Post $post       Post.
	 * @param array    $attributes Block attributes.
	 */
	private static function image( \WP_Post $post, array $attributes ): ?array {
		$id   = (int) get_post_thumbnail_id( $post );
		$size = isset( $attributes['sizeSlug'] ) && is_string( $attributes['sizeSlug'] ) && '' !== $attributes['sizeSlug'] ? $attributes['sizeSlug'] : 'large';
		$src  = $id > 0 ? wp_get_attachment_image_src( $id, $size ) : false;
		if ( ! $src ) {
			return null;
		}
		$alt = trim( (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) );
		return array(
			'id'     => $id,
			'src'    => (string) $src[0],
			'width'  => (int) $src[1],
			'height' => (int) $src[2],
			'srcset' => (string) wp_get_attachment_image_srcset( $id, $size ),
			'sizes'  => (string) wp_get_attachment_image_sizes( $id, $size ),
			'alt'    => '' !== $alt ? $alt : html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES, 'UTF-8' ),
		);
	}

	/**
	 * Puts the image into the figure; an image block without a static image
	 * saves no markup, so the figure is created.
	 *
	 * @param string $content    Markup.
	 * @param array  $image      Image data.
	 * @param array  $attributes Block attributes.
	 */
	private static function set_image( string $content, array $image, array $attributes ): string {
		if ( false === strpos( $content, '<img' ) ) {
			$custom  = isset( $attributes['className'] ) && is_string( $attributes['className'] ) ? $attributes['className'] : '';
			$content = '<figure class="' . esc_attr( trim( 'wp-block-webora-image ' . $custom ) ) . '"><img/></figure>';
		}
		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag( 'img' ) ) {
			return $content;
		}
		foreach ( iterator_to_array( $tags->class_list(), false ) as $class_name ) {
			if ( preg_match( '/^wp-image-\d+$/D', $class_name ) ) {
				$tags->remove_class( $class_name );
			}
		}
		$tags->add_class( 'wp-image-' . $image['id'] );
		$tags->set_attribute( 'src', $image['src'] );
		$tags->set_attribute( 'alt', $image['alt'] );
		$tags->set_attribute( 'width', (string) $image['width'] );
		$tags->set_attribute( 'height', (string) $image['height'] );
		foreach ( array( 'srcset', 'sizes' ) as $name ) {
			if ( '' === $image[ $name ] ) {
				$tags->remove_attribute( $name );
			} else {
				$tags->set_attribute( $name, $image[ $name ] );
			}
		}
		return $tags->get_updated_html();
	}

	/**
	 * Sets the link of the image: changes the address of an existing link
	 * (keeping target and rel), wraps the image in a new one, or removes the
	 * link when the address is empty.
	 *
	 * @param string $content Markup.
	 * @param string $url     Sanitized address.
	 */
	private static function set_image_link( string $content, string $url ): string {
		$tags = new \WP_HTML_Tag_Processor( $content );
		while ( $tags->next_tag( 'a' ) ) {
			if ( $tags->has_class( 'wp-block-webora-image__link' ) ) {
				if ( '' === $url ) {
					return (string) preg_replace( '#<a\b[^>]*\bwp-block-webora-image__link\b[^>]*>(.*?)</a>#s', '$1', $content, 1 );
				}
				$tags->set_attribute( 'href', $url );
				return $tags->get_updated_html();
			}
		}
		if ( '' === $url ) {
			return $content;
		}
		return (string) preg_replace_callback(
			'#<img\b[^>]*>#',
			static function ( $image ) use ( $url ) {
				return '<a class="wp-block-webora-image__link" href="' . esc_url( $url ) . '">' . $image[0] . '</a>';
			},
			$content,
			1
		);
	}

	/**
	 * Sets or removes the href of the root tag.
	 *
	 * @param string $content Markup.
	 * @param string $url     Sanitized address.
	 */
	private static function set_root_href( string $content, string $url ): string {
		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		if ( '' === $url ) {
			$tags->remove_attribute( 'href' );
		} else {
			$tags->set_attribute( 'href', $url );
		}
		return $tags->get_updated_html();
	}

	/**
	 * Replaces the content of the root tag.
	 *
	 * @param string $content Markup.
	 * @param string $html    Escaped HTML.
	 */
	private static function set_inner( string $content, string $html ): string {
		return (string) preg_replace_callback(
			'#^(\s*<([a-z][a-z0-9]*)\b[^>]*>).*(</\2>\s*)$#is',
			static function ( $parts ) use ( $html ) {
				return $parts[1] . $html . $parts[3];
			},
			$content,
			1
		);
	}
}
