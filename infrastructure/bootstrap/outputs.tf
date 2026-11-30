output "terraform_state_bucket" {
  description = "Terraform remote state bucket name"
  value       = google_storage_bucket.terraform_state.name
}

output "terraform_state_bucket_url" {
  description = "Terraform remote state bucket URL"
  value       = google_storage_bucket.terraform_state.url
}