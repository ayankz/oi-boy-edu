provider "google" {
  project               = var.project_id
  region                = "australia-southeast1"
  user_project_override = true
  billing_project       = var.project_id
}