# Docker images. The free tier has 0.5 GB, so only the newest three images are kept.
resource "google_artifact_registry_repository" "images" {
  repository_id = local.app_name
  location      = var.region
  format        = "DOCKER"
  description   = "Images of the Mental Load App"

  cleanup_policy_dry_run = false

  cleanup_policies {
    id     = "delete-old-images"
    action = "DELETE"
    condition {
      tag_state = "ANY"
    }
  }

  # A version that matches both policies is kept.
  cleanup_policies {
    id     = "keep-newest-images"
    action = "KEEP"
    most_recent_versions {
      keep_count = 3
    }
  }

  depends_on = [google_project_service.apis]
}
