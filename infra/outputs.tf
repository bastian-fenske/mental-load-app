output "service_url" {
  description = "Address of the app. Shows a placeholder page until the workflow has deployed the first image."
  value       = google_cloud_run_v2_service.app.uri
}

output "app_password" {
  description = "Password of the app (any user name). Read with: terraform output -raw app_password"
  value       = var.password_protected ? random_password.app[0].result : null
  sensitive   = true
}

output "state_bucket" {
  description = "Bucket for the Terraform state, see backend.tf.example."
  value       = google_storage_bucket.state.name
}
