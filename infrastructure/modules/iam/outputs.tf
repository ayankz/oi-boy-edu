output "service_account_emails" {
  description = "Map of service account emails"

  value = {
    for key, account in google_service_account.accounts :
    key => account.email
  }
}