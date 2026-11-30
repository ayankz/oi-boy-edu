output "iap_ssh_rule_id" {
  description = "IAP SSH firewall rule ID"
  value       = google_compute_firewall.allow_iap_ssh.id
}