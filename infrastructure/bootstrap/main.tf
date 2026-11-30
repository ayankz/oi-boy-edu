resource "google_storage_bucket" "terraform_state" {
  name     = "oi-boy-dev-tfstate-935480247706"
  location = "AUSTRALIA-SOUTHEAST1"

  storage_class = "STANDARD"

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  force_destroy = false

  versioning {
    enabled = true
  }

  lifecycle {
    prevent_destroy = true
  }

  labels = {
    project     = "oi-boy"
    environment = "dev"
    purpose     = "terraform-state"
    managed_by  = "terraform"
  }
}