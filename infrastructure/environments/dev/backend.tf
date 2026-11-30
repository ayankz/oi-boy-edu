terraform {
  backend "gcs" {
    bucket = "oi-boy-dev-tfstate-935480247706"
    prefix = "environments/dev"
  }
}