variable "project_id" {
  type        = string
  description = "Existing Google Cloud project with billing enabled."
}

variable "region" {
  type        = string
  default     = "europe-west1"
  description = "Region of Cloud Run, the image repository and the buckets. Cloud Storage's free tier only covers us-central1, us-east1 and us-west1."
}

variable "github_repository" {
  type        = string
  default     = "bastian-fenske/mental-load-app"
  description = "GitHub repository as owner/name. Only its Actions may deploy, and it receives the variables for the workflow."

  validation {
    condition     = can(regex("^[^/]+/[^/]+$", var.github_repository))
    error_message = "Use the form owner/name."
  }
}

variable "backup_days" {
  type        = number
  default     = 30
  description = "How long overwritten versions of the project data are kept."
}

variable "password_protected" {
  type        = bool
  default     = true
  description = "Protect the whole app with a generated password (HTTP Basic auth, any user name). Read it with: terraform output -raw app_password"
}
