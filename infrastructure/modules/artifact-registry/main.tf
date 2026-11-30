resource "google_artifact_registry_repository" "main" {
  project       = var.project_id
  location      = var.region
  repository_id = var.repository_id
  description   = "Oi-Boy Docker Images"
  format        = "DOCKER"

  docker_config {
    immutable_tags = true
  }
}
