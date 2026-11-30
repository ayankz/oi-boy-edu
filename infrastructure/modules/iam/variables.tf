variable "project_id" {
  description = "Google Cloud project ID"
  type        = string
}

variable "service_accounts" {
  description = "Service accounts to create"
  type        = map(string)
}
