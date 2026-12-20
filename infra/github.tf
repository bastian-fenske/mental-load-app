# The values the deploy workflow reads as ${{ vars.* }}, so nobody has to copy them by hand.
resource "github_actions_variable" "workflow" {
  for_each = {
    GCP_PROJECT_ID                 = var.project_id
    GCP_REGION                     = var.region
    GCP_WORKLOAD_IDENTITY_PROVIDER = google_iam_workload_identity_pool_provider.github.name
    GCP_DEPLOY_SERVICE_ACCOUNT     = google_service_account.deployer.email
  }

  repository    = local.github_repository_name
  variable_name = each.key
  value         = each.value
}
