terraform {
  required_providers {
    proxmox = {
      source  = "telmate/proxmox"
      version = "3.0.2-rc07"
    }
  }
}

provider "proxmox" {
  pm_api_url          = var.proxmox_api_url
  pm_api_token_id     = var.proxmox_token_id
  pm_api_token_secret = var.proxmox_token_secret
  pm_tls_insecure     = true
}

resource "proxmox_lxc" "disc_press" {
  target_node  = "$self:target_node"
  hostname     = "$self:hostname"
  ostemplate   = "$self:lxc_template"
  unprivileged = true
  onboot       = true
  start        = true

  vmid   = $infra:main.vmid
  cores  = $self:cores
  memory = $self:memory

  # Footage, discs and images are on this volume, and go when it goes.
  rootfs {
    storage = "$self:storage"
    size    = "${self:disk}G"
  }

  network {
    name   = "eth0"
    bridge = "$system:network.bridge"
    tag    = $self:vlan
    ip     = "$infra:main.cidr"
    gw     = "$self:gateway"
  }

  ssh_public_keys = <<-EOT
    $system:ssh.public_key
  EOT
}
