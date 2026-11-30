variable "network_name" {
  description = "Name of the VPC network"
  type        = string
}

variable "region" {
  description = "Google Cloud region"
  type        = string
}

variable "app_subnet_cidr" {
  description = "CIDR range for application subnet"
  type        = string
}

variable "db_subnet_cidr" {
  description = "CIDR range for database subnet"
  type        = string
}