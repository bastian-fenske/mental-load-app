# Deployment to Google Cloud

The Google Cloud resources are described as code in `infra/` (Terraform, OpenTofu works as well). Every push to
`main` then runs the tests, builds one Docker image (backend plus built frontend) and deploys it to Cloud Run
(`.github/workflows/deploy.yml`).

```
Terraform (infra/, run by you)       creates everything below, plus the GitHub Actions variables

GitHub Actions ──(keyless login, Workload Identity Federation)──▶ Google Cloud
   test → docker build → push to Artifact Registry → replace the image of the Cloud Run service

Browser ──▶ Cloud Run service (https://mental-load-app-<hash>-<region>.a.run.app)
              ├─ /       the built frontend
              └─ /api    GET reads, PUT replaces the project JSON
                           └─▶ Cloud Storage bucket, object project.json (versioned)
```

The service uses the address that Cloud Run assigns, no custom domain is needed.

## What Terraform manages

| File | Resources |
|---|---|
| `project.tf` | the APIs that are needed |
| `storage.tf` | data bucket (versioned, overwritten versions deleted after `backup_days`), bucket for the Terraform state |
| `registry.tf` | Artifact Registry repository, keeps only the newest three images |
| `accounts.tf` | runtime and deploy service accounts, their roles, Workload Identity pool and provider restricted to one repository |
| `service.tf` | Cloud Run service (scale to zero, one instance at most), public access, generated password in Secret Manager |
| `github.tf` | the four variables the workflow reads (`GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT`) |

Terraform owns the settings of the service. The workflow only replaces the image, so the image of the service is
ignored by Terraform and later `terraform apply` runs do not roll a deployment back.

### Variables

| Variable | Meaning | Default |
|---|---|---|
| `project_id` | existing Google Cloud project | required |
| `region` | region of Cloud Run, the image repository and the buckets | `europe-west1` |
| `github_repository` | `owner/name`, only its Actions may deploy | `bastian-fenske/mental-load-app` |
| `backup_days` | how long overwritten versions of the data are kept | `30` |
| `password_protected` | generate a password for the whole app | `true` |

## One-time setup

Prerequisites: a Google Cloud project with a billing account linked, `gcloud`, Terraform (1.6 or newer) or
OpenTofu, and the GitHub CLI.

```
gcloud auth application-default login
export GITHUB_TOKEN="$(gh auth token)"        # needs the repo scope, it writes the Actions variables

cd infra
cp terraform.tfvars.example terraform.tfvars   # set project_id
terraform init
terraform apply
```

The first apply creates everything except a real deployment: the service shows a placeholder page until the
workflow has run. Push to `main` or start the workflow by hand (Actions → Deploy → Run workflow). The address is
in the run summary and in `terraform output service_url`.

The password of the app (HTTP Basic auth, any user name) is generated and kept in Secret Manager:

```
terraform output -raw app_password
```

Without a password, everyone who knows the address can read and overwrite the data. Set
`password_protected = false` in `terraform.tfvars` to switch it off. The password is part of the Terraform state,
so keep the state private.

### Moving the state into the bucket

The state starts on your disk. The apply also created a state bucket: copy `backend.tf.example` to `backend.tf`,
put the bucket name from `terraform output state_bucket` into it and run `terraform init -migrate-state`.
Commit `backend.tf`, but never the state itself (`.gitignore` keeps `*.tfstate` out).

## The API

The backend does not know the data model, validation stays in the frontend (zod).

| Request | Answer |
|---|---|
| `GET /api` | `200` with the stored JSON text, `204` if nothing is stored yet |
| `PUT /api` | `204` after replacing the stored text; `400` if the body is not JSON, `413` above 1 MiB |

## Operations

Restore an earlier version of the data:

```
gcloud storage ls --all-versions gs://<project id>-mental-load-data/project.json
gcloud storage cp "gs://<project id>-mental-load-data/project.json#<generation>" gs://<project id>-mental-load-data/project.json
```

Logs: Cloud Run → mental-load-app → Logs. Roll back: Cloud Run → Revisions → "Manage traffic".
Remove everything: `terraform destroy` (the buckets are protected against deletion while they hold objects).

## Run the image locally

```
docker build -t mental-load-app .
docker run --rm -p 8080:8080 -v mental-load-data:/app/data mental-load-app
```

Without `PROJECT_BUCKET` the backend stores the project in a local file (`DATA_FILE`).

## Settings of the backend

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | listen port (Cloud Run sets it) | `8080` |
| `PROJECT_BUCKET` | Cloud Storage bucket; without it a local file is used | unset |
| `PROJECT_OBJECT` | object name in the bucket | `project.json` |
| `DATA_FILE` | local file when no bucket is set | `data/project.json` |
| `STATIC_DIR` | directory with the built frontend | unset (API only) |
| `APP_PASSWORD` | password for the whole app | unset |

Terraform sets `PROJECT_BUCKET` and `APP_PASSWORD` on the service.