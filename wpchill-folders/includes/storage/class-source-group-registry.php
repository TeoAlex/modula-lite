<?php
/**
 * Host-registered source groups besides All / Uncategorized / media folders.
 *
 * Empty when storage entitlement is false.
 *
 * @package WPChill_Folders
 */

namespace WPChill\Folders\Storage;

defined( 'ABSPATH' ) || exit;

/**
 * Class Source_Group_Registry
 */
final class Source_Group_Registry {

	/**
	 * @var bool
	 */
	private $entitled;

	/**
	 * @var array[]
	 */
	private $groups = array();

	/**
	 * @param bool $entitled Storage entitlement.
	 */
	public function __construct( $entitled ) {
		$this->entitled = (bool) $entitled;
	}

	/**
	 * @param string                     $id      Source group id (host-chosen).
	 * @param string                     $label   Sidebar label.
	 * @param Source_Group_List_Adapter  $adapter List adapter.
	 * @return bool True when registered.
	 */
	public function register( $id, $label, Source_Group_List_Adapter $adapter ) {
		if ( ! $this->entitled ) {
			return false;
		}

		$id = sanitize_key( (string) $id );
		if ( '' === $id ) {
			return false;
		}

		$this->groups[ $id ] = array(
			'id'      => $id,
			'label'   => (string) $label,
			'adapter' => $adapter,
		);

		return true;
	}

	/**
	 * @return array[] Registered groups (id, label, adapter). Empty when not entitled.
	 */
	public function all() {
		if ( ! $this->entitled ) {
			return array();
		}

		return array_values( $this->groups );
	}

	/**
	 * @param string $id Source group id.
	 * @return array{id:string,label:string,adapter:Source_Group_List_Adapter}|null
	 */
	public function find( $id ) {
		if ( ! $this->entitled ) {
			return null;
		}

		$id = sanitize_key( (string) $id );
		if ( '' === $id || ! isset( $this->groups[ $id ] ) ) {
			return null;
		}

		return $this->groups[ $id ];
	}

	/**
	 * Public source-group rows (no list adapters).
	 *
	 * @return array[]
	 */
	public function summaries() {
		$out = array();
		foreach ( $this->all() as $group ) {
			$out[] = array(
				'id'    => (string) $group['id'],
				'label' => (string) $group['label'],
			);
		}
		return $out;
	}
}
