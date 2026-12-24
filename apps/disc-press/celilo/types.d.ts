/**
 * The module's settings, as `variables.owns` in manifest.yml has them.
 * `celilo module types generate` writes this file again from there.
 */
export type DiscPressConfig = {
	/** Proxmox node for the container (auto-derived) */
	target_node?: string
	/** LXC template path (auto-derived) */
	lxc_template?: string
	/** Gateway address (auto-derived from the selected zone) */
	gateway?: string
	/** VLAN tag (auto-derived from the selected zone) */
	vlan?: number
	/** Linux hostname for the container */
	hostname: string
	/** Fleet-only FQDN registered through private_web */
	public_hostname: string
	/** HTTP port behind private_web */
	app_port: number
	/** Where the burner module's controller answers. */
	burner_url: string
}
