variable "network_id" {
  description = "VPC network ID"
  type        = string
}

variable "network_name" {
  description = "VPC network name"
  type        = string
}
variable "wordpress_service_account" {
  type = string
}

variable "mysql_service_account" {
  type = string
}

variable "n8n_service_account" {
  type = string
}