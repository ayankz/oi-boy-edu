resource "google_identity_platform_config" "auth" {
  project = var.project_id

  authorized_domains = [
    "localhost",
    "${var.project_id}.firebaseapp.com",
    "${var.project_id}.web.app",
    trimprefix(module.cloud_run.service_uri, "https://"),
    "oi-boy.ayan-dev.online"
  ]
  depends_on = [
    google_project_service.identitytoolkit
  ]
}

resource "google_project_iam_custom_role" "auth_session" {
  project     = var.project_id
  role_id     = "oiBoyAuthSession"
  title       = "Oi-Boy Auth Session Manager"
  description = "Manage application authentication sessions"

  permissions = [
    "firebaseauth.users.createSession",
    "firebaseauth.users.get",
    "firebaseauth.users.update"
  ]
}

resource "google_project_iam_member" "auth_session" {
  project = var.project_id
  role    = google_project_iam_custom_role.auth_session.name
  member  = "serviceAccount:${module.iam.service_account_emails["oi-boy-frontend-sa"]}"
}