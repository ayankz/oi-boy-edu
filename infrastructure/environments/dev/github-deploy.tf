variable "github_repository_id" {
  description = "Numeric GitHub repository ID for ayankz/oi-boy-edu"
  type        = string

  validation {
    condition     = can(regex("^[0-9]+$", var.github_repository_id))
    error_message = "Use the numeric GitHub repository ID."
  }
}

resource "google_iam_workload_identity_pool" "github_cd" {
  project                   = "oi-boy-dev"
  workload_identity_pool_id = "github-cloud-run"
  display_name              = "GitHub Cloud Run deployments"
}

resource "google_iam_workload_identity_pool_provider" "github_cd" {
  project                            = google_iam_workload_identity_pool.github_cd.project
  workload_identity_pool_id          = google_iam_workload_identity_pool.github_cd.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub Actions"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }

  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository_id" = "assertion.repository_id"
  }

  attribute_condition = <<-CEL
    assertion.repository_id == '${var.github_repository_id}' &&
    assertion.ref == 'refs/heads/main' &&
    assertion.workflow_ref == 'ayankz/oi-boy-edu/.github/workflows/cloud-run-cd.yml@refs/heads/main' &&
    assertion.event_name == 'workflow_dispatch' &&
    assertion.sub == 'repo:ayankz/oi-boy-edu:environment:cloud-run-dev'
  CEL
}

resource "google_service_account" "github_cd" {
  project      = "oi-boy-dev"
  account_id   = "oi-boy-web-deployer"
  display_name = "GitHub Cloud Run deployer"
}

resource "google_service_account_iam_member" "github_cd_federation" {
  service_account_id = google_service_account.github_cd.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github_cd.name}/attribute.repository_id/${var.github_repository_id}"
}

resource "google_artifact_registry_repository_iam_member" "github_cd_writer" {
  project    = google_service_account.github_cd.project
  location   = "australia-southeast1"
  repository = module.artifact_registry.repository_id
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.github_cd.email}"
}

resource "google_cloud_run_v2_service_iam_member" "github_cd_developer" {
  project  = google_service_account.github_cd.project
  location = "australia-southeast1"
  name     = module.cloud_run.service_name
  role     = "roles/run.developer"
  member   = "serviceAccount:${google_service_account.github_cd.email}"
}

resource "google_service_account_iam_member" "github_cd_runtime" {
  service_account_id = "projects/${google_service_account.github_cd.project}/serviceAccounts/${module.iam.service_account_emails["oi-boy-frontend-sa"]}"
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.github_cd.email}"
}

output "github_cloud_run_cd_variables" {
  description = "Variables for the cloud-run-dev GitHub environment"
  value = {
    GCP_WORKLOAD_IDENTITY_PROVIDER = google_iam_workload_identity_pool_provider.github_cd.name
    GCP_DEPLOYER_SERVICE_ACCOUNT   = google_service_account.github_cd.email
    CLOUD_RUN_HEALTH_URL           = "http://${module.load_balancer.public_ip}/api/health"
  }
}
