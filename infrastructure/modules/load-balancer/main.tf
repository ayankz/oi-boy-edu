resource "google_compute_instance_group" "backend" {
  project   = var.project_id
  name      = "${var.name}-ig"
  zone      = var.zone
  instances = var.instances

  named_port {
    name = "http"
    port = var.backend_port
  }
}
resource "google_compute_health_check" "backend" {
  project = var.project_id
  name    = "${var.name}-hc"

  check_interval_sec  = 5
  timeout_sec         = 5
  healthy_threshold   = 2
  unhealthy_threshold = 2

  http_health_check {
    port         = var.backend_port
    request_path = var.health_check_path
  }
}
resource "google_compute_backend_service" "backend" {
  project               = var.project_id
  name                  = "${var.name}-backend"
  protocol              = "HTTP"
  port_name             = "http"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  timeout_sec           = 30

  health_checks = [
    google_compute_health_check.backend.id
  ]

  backend {
    group           = google_compute_instance_group.backend.self_link
    balancing_mode  = "UTILIZATION"
    capacity_scaler = 1.0
  }

  log_config {
    enable      = true
    sample_rate = 1.0
  }
}
resource "google_compute_url_map" "main" {
  project = var.project_id
  name    = "${var.name}-url-map"

  default_service = google_compute_backend_service.cloud_run.id

  host_rule {
    hosts        = [var.domains[0]]
    path_matcher = "nextjs"
  }

  host_rule {
    hosts        = [var.domains[1]]
    path_matcher = "wordpress"
  }

  path_matcher {
    name            = "nextjs"
    default_service = google_compute_backend_service.cloud_run.id
  }

  path_matcher {
    name            = "wordpress"
    default_service = google_compute_backend_service.backend.id
  }
}
resource "google_compute_target_http_proxy" "main" {
  project = var.project_id
  name    = "${var.name}-http-proxy"
  url_map = google_compute_url_map.http_redirect.id
}
resource "google_compute_global_address" "main" {
  project      = var.project_id
  name         = "${var.name}-ip"
  address_type = "EXTERNAL"
  ip_version   = "IPV4"
}
resource "google_compute_global_forwarding_rule" "http" {
  project               = var.project_id
  name                  = "${var.name}-http"
  ip_address            = google_compute_global_address.main.address
  target                = google_compute_target_http_proxy.main.id
  port_range            = "80"
  ip_protocol           = "TCP"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  network_tier          = "PREMIUM"
}

resource "google_compute_region_network_endpoint_group" "cloud_run" {
  project               = var.project_id
  name                  = "${var.name}-cloud-run-neg"
  region                = var.region
  network_endpoint_type = "SERVERLESS"

  cloud_run {
    service = var.cloud_run_service_name
  }
}
resource "google_compute_backend_service" "cloud_run" {
  project               = var.project_id
  name                  = "${var.name}-cloud-run-backend"
  protocol              = "HTTP"
  load_balancing_scheme = "EXTERNAL_MANAGED"

  backend {
    group = google_compute_region_network_endpoint_group.cloud_run.id
  }

  log_config {
    enable      = true
    sample_rate = 1.0
  }
}
resource "google_compute_managed_ssl_certificate" "main" {
  project = var.project_id
  name    = "${var.name}-ssl"

  managed {
    domains = var.domains
  }
}
resource "google_compute_target_https_proxy" "main" {
  project = var.project_id
  name    = "${var.name}-https-proxy"

  url_map = google_compute_url_map.main.id

  ssl_certificates = [
    google_compute_managed_ssl_certificate.main.id
  ]
}
resource "google_compute_global_forwarding_rule" "https" {
  project               = var.project_id
  name                  = "${var.name}-https"
  ip_address            = google_compute_global_address.main.address
  target                = google_compute_target_https_proxy.main.id
  port_range            = "443"
  ip_protocol           = "TCP"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  network_tier          = "PREMIUM"
}
resource "google_compute_url_map" "http_redirect" {
  project = var.project_id
  name    = "${var.name}-http-redirect"

  default_url_redirect {
    https_redirect         = true
    strip_query            = false
    redirect_response_code = "MOVED_PERMANENTLY_DEFAULT"
  }
}