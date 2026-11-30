output "wordpress_public_ip" {
  value = module.load_balancer.public_ip
}
output "artifact_registry_url" {
  value = module.artifact_registry.repository_url
}
output "cloud_run_url" {
  description = "Cloud Run service URL"
  value       = module.cloud_run.service_uri
}
output "n8n_private_ip" {
  value = module.n8n.private_ip
}