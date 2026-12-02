module "network" {
  source = "../../modules/network"

  network_name    = "oi-boy-vpc"
  region          = "australia-southeast1"
  app_subnet_cidr = "10.10.1.0/24"
  db_subnet_cidr  = "10.10.2.0/24"
}
module "firewall" {
  source = "../../modules/firewall"

  network_id   = module.network.network_id
  network_name = "oi-boy-vpc"

  wordpress_service_account = module.iam.service_account_emails["oi-boy-wordpress-sa"]

  n8n_service_account = module.iam.service_account_emails["oi-boy-n8n-sa"]

  mysql_service_account = module.iam.service_account_emails["oi-boy-mysql-sa"]
}
module "nat" {
  source = "../../modules/nat"

  network_id   = module.network.network_id
  network_name = "oi-boy-vpc"
  region       = "australia-southeast1"
}
module "iam" {
  source = "../../modules/iam"

  project_id = "oi-boy-dev"

  service_accounts = {
    oi-boy-wordpress-sa = "WordPress Service Account"
    oi-boy-mysql-sa     = "MySQL Service Account"
    oi-boy-backend-sa   = "NestJS Service Account"
    oi-boy-postgres-sa  = "PostgreSQL Service Account"
    oi-boy-frontend-sa  = "Next.js Service Account"
    oi-boy-n8n-sa       = "n8n Service Account"
  }
}
module "wordpress" {
  source = "../../modules/compute"

  project_id   = "oi-boy-dev"
  name         = "oi-boy-wordpress"
  machine_type = "e2-small"
  zone         = "australia-southeast1-a"

  subnet_id = module.network.app_subnet_id

  service_account_email = module.iam.service_account_emails["oi-boy-wordpress-sa"]

  disk_size = 20
}
module "mysql" {
  source = "../../modules/compute"

  project_id   = "oi-boy-dev"
  name         = "oi-boy-mysql"
  machine_type = "e2-small"
  zone         = "australia-southeast1-a"

  subnet_id = module.network.db_subnet_id

  service_account_email = module.iam.service_account_emails["oi-boy-mysql-sa"]

  disk_size = 20
}
module "load_balancer" {
  source = "../../modules/load-balancer"

  project_id = "oi-boy-dev"
  name       = "oi-boy-wordpress-lb"
  zone       = "australia-southeast1-a"
  region     = "australia-southeast1"

  cloud_run_service_name = module.cloud_run.service_name
  instances = [
    module.wordpress.self_link
  ]

  backend_port = 80

  domains = [
    "oi-boy.ayan-dev.online",
    "cms.ayan-dev.online"
  ]
}
module "artifact_registry" {
  source = "../../modules/artifact-registry"

  project_id    = "oi-boy-dev"
  region        = "australia-southeast1"
  repository_id = "oi-boy"
}
module "cloud_run" {
  source = "../../modules/cloud-run"

  project_id = "oi-boy-dev"
  name       = "oi-boy-web"
  region     = "australia-southeast1"

  image = "${module.artifact_registry.repository_url}/web:v3"

  service_account_email = module.iam.service_account_emails["oi-boy-frontend-sa"]

  network_id   = module.network.network_id
  subnet_id    = module.network.app_subnet_id
  network_tags = ["cloud-run-web"]

  environment_variables = {
    WORDPRESS_API_URL   = "http://${module.wordpress.private_ip}"
    AUTH_TRUSTED_ORIGIN = "https://oi-boy.ayan-dev.online"
  }
}
module "n8n" {
  source = "../../modules/compute"

  project_id   = "oi-boy-dev"
  name         = "oi-boy-n8n"
  machine_type = "e2-small"
  zone         = "australia-southeast1-a"

  subnet_id = module.network.app_subnet_id

  service_account_email = module.iam.service_account_emails["oi-boy-n8n-sa"]

  disk_size = 20
}