variable "project_id" {
  type = string
}

variable "name" {
  type = string
}

variable "machine_type" {
  type = string
}

variable "zone" {
  type = string
}

variable "subnet_id" {
  type = string
}

variable "service_account_email" {
  type = string
}

variable "disk_size" {
  type    = number
  default = 20
}
