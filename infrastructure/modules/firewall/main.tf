resource "google_compute_firewall" "allow_iap_ssh" {
  name      = "${var.network_name}-allow-iap-ssh"
  network   = var.network_id
  direction = "INGRESS"
  priority  = 1000

  source_ranges = ["35.235.240.0/20"]
  target_tags   = ["iap-ssh"]

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }
}

resource "google_compute_firewall" "allow_wordpress_mysql" {
  name      = "${var.network_name}-allow-wordpress-mysql"
  network   = var.network_id
  direction = "INGRESS"
  priority  = 1000

  source_service_accounts = [
    var.wordpress_service_account
  ]

  target_service_accounts = [
    var.mysql_service_account
  ]

  allow {
    protocol = "tcp"
    ports    = ["3306"]
  }
}

resource "google_compute_firewall" "allow_lb_wordpress" {
  name      = "${var.network_name}-allow-lb-wordpress"
  network   = var.network_id
  direction = "INGRESS"
  priority  = 1000

  source_ranges = [
    "35.191.0.0/16",
    "130.211.0.0/22"
  ]

  target_service_accounts = [
    var.wordpress_service_account
  ]

  allow {
    protocol = "tcp"
    ports    = ["80"]
  }
}

resource "google_compute_firewall" "allow_cloud_run_wordpress" {
  name      = "${var.network_name}-allow-cloud-run-wordpress"
  network   = var.network_id
  direction = "INGRESS"

  source_ranges = ["10.10.1.0/24"]

  target_service_accounts = [
    var.wordpress_service_account
  ]

  allow {
    protocol = "tcp"
    ports    = ["80"]
  }
}
resource "google_compute_firewall" "allow_n8n_wordpress_https" {
  name      = "${var.network_name}-allow-n8n-wordpress-https"
  network   = var.network_id
  direction = "INGRESS"

  source_service_accounts = [
    var.n8n_service_account
  ]

  target_service_accounts = [
    var.wordpress_service_account
  ]

  allow {
    protocol = "tcp"
    ports    = ["443"]
  }
}