variable "project_id" {
  type = string
}

variable "name" {
  type = string
}

variable "zone" {
  type = string
}

variable "instances" {
  type = list(string)
}

variable "backend_port" {
  type    = number
  default = 80
}

variable "health_check_path" {
  type    = string
  default = "/healthz"
}

variable "region" {
  type = string
}

variable "cloud_run_service_name" {
  type = string
}

variable "domains" {
  description = "Domains for the managed SSL certificate"
  type        = list(string)
}