output "public_ip" {
  value = google_compute_global_address.main.address
}

output "backend_service_name" {
  value = google_compute_backend_service.backend.name
}

output "instance_group_name" {
  value = google_compute_instance_group.backend.name
}

output "url_map_name" {
  value = google_compute_url_map.main.name
}