# The Cloud Run service. Terraform owns its settings, the GitHub workflow only replaces the image.

resource "google_cloud_run_v2_service" "app" {
  name                = local.app_name
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    service_account = google_service_account.runtime.email

    # One instance keeps the cost bounded, scaling to zero keeps it at nothing while unused.
    scaling {
      min_instance_count = 0
      max_instance_count = 1
    }

    containers {
      # Placeholder until the workflow deploys the first real image.
      image = "us-docker.pkg.dev/cloudrun/container/hello"

      env {
        name  = "PROJECT_BUCKET"
        value = google_storage_bucket.data.name
      }

      dynamic "env" {
        for_each = var.password_protected ? [1] : []
        content {
          name = "APP_PASSWORD"
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.password[0].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    # Set by the deploy workflow and by gcloud, not by Terraform.
    ignore_changes = [
      template[0].containers[0].image,
      template[0].labels,
      labels,
      client,
      client_version,
    ]
  }

  depends_on = [
    google_project_service.apis,
    google_storage_bucket_iam_member.runtime_uses_data,
    google_secret_manager_secret_iam_member.runtime_reads_password,
    google_secret_manager_secret_version.password,
  ]
}

# Open to the internet, the app protects itself with the password (if enabled).
resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.app.name
  location = google_cloud_run_v2_service.app.location
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# The generated password, kept in Secret Manager and handed to the service from there.

resource "random_password" "app" {
  count = var.password_protected ? 1 : 0

  length  = 24
  special = false
}

resource "google_secret_manager_secret" "password" {
  count = var.password_protected ? 1 : 0

  secret_id = "${local.app_name}-password"

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "password" {
  count = var.password_protected ? 1 : 0

  secret      = google_secret_manager_secret.password[0].id
  secret_data = random_password.app[0].result
}

resource "google_secret_manager_secret_iam_member" "runtime_reads_password" {
  count = var.password_protected ? 1 : 0

  secret_id = google_secret_manager_secret.password[0].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}
