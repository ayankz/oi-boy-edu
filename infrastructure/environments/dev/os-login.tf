resource "google_compute_project_metadata_item" "os_login" {
  project = "oi-boy-dev"
  key     = "enable-oslogin"
  value   = "TRUE"
}
