output "network_id" {
  value = google_compute_network.vpc.id
}

output "app_subnet_id" {
  value = google_compute_subnetwork.app.id
}

output "db_subnet_id" {
  value = google_compute_subnetwork.db.id
}