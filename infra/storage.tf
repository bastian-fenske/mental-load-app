# The project data: one object, project.json. Versioning keeps every overwritten version for
# var.backup_days days, that is the backup.
resource "google_storage_bucket" "data" {
  name                        = "${var.project_id}-mental-load-data"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  lifecycle_rule {
    action {
      type = "Delete"
    }
    condition {
      with_state                 = "ARCHIVED"
      days_since_noncurrent_time = var.backup_days
    }
  }

  depends_on = [google_project_service.apis]
}

# Holds the Terraform state once it is moved there (see backend.tf.example).
resource "google_storage_bucket" "state" {
  name                        = "${var.project_id}-tfstate"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  depends_on = [google_project_service.apis]
}
