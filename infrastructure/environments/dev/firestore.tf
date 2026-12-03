resource "google_firestore_database" "main" {
  project          = var.project_id
  name             = "(default)"
  location_id      = "australia-southeast1"
  type             = "FIRESTORE_NATIVE"
  database_edition = "STANDARD"
  depends_on       = [google_project_service.firestore]
}

resource "google_project_iam_member" "firestore_user" {
  project = var.project_id
  role    = "roles/datastore.user"
  member  = "serviceAccount:${module.iam.service_account_emails["oi-boy-frontend-sa"]}"
}
