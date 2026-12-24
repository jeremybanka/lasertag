output "container_id" {
  value       = proxmox_lxc.disc_press.vmid
  description = "Proxmox VMID of the disc press"
}

output "ip_address" {
  value       = try(split("/", proxmox_lxc.disc_press.network[0].ip)[0], "")
  description = "IPv4 address of the disc press"
}

output "hostname" {
  value       = proxmox_lxc.disc_press.hostname
  description = "Hostname of the disc press"
}
