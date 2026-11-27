# RVITIANS Developer & Operations API Contract (PHP 8.1+ Edition)

## Authentication

1. **Developer Key Header (`X-RVIT-Dev-Key`)**:
   Set `RVIT_DEV_KEY` (or `RVIT_ADMIN_PASSWORD`) in `php/.env` and pass:
   `X-RVIT-Dev-Key: <your-secret>`
2. **Browser Admin Session**:
   Authenticate via `/admin/login.php` or `POST /api/admin.php` with `{ "operation": "login", "passcode": "..." }`. Session requests must include `csrf_token`.

## Developer Endpoints (`/api/developer.php` & `/api/rvit/developer/*`)

- `GET /api/developer.php` (alias `/api/rvit/developer/requests`)
  - Optional query params: `?status=pending_review|accepted|questions_sent|declined`
  - Returns `{ ok, count, requests }` with `trackingTokenHash` stripped.
- `GET /api/developer.php?ref=RVIT-2026-00001` (alias `/api/rvit/developer/requests/RVIT-2026-00001`)
  - Returns full request record including `conceptualBrief`, `features`, `messages`, and `auditLog`.
- `POST /api/developer.php` (Triage)
  ```json
  {
    "referenceId": "RVIT-2026-00001",
    "action": "ACCEPT",
    "actor": "RVIT Lead Architect",
    "note": "Assigned to Cloud Pod A."
  }
  ```
  Allowed `action` values: `ACCEPT`, `ASK_QUESTIONS`, `DECLINE`.
- `POST /api/developer.php` (Developer Reply)
  ```json
  {
    "operation": "message",
    "referenceId": "RVIT-2026-00001",
    "authorName": "RVIT Engineering Pod",
    "content": "Please confirm your target launch date and payment gateway preference."
  }
  ```

## Client Tracking Endpoints (`/api/request.php` & `/api/rvit/request/*`)

- `GET /api/request.php?ref=RVIT-2026-00001&token=<32-char-token>`
  - Verifies SHA-256 `trackingTokenHash` via `hash_equals` and returns live status + client-developer thread.
- `POST /api/request.php`
  - Appends a client follow-up message after verifying `referenceId` + `token` + `csrf_token`.

## Admin & Executive CRM Endpoints (`/api/admin.php` & `/api/rvit/admin/*`)

- `GET /api/admin.php?view=stats`: Runtime health, storage readiness, integration booleans (zero secrets), and pipeline KPI counts.
- `GET /api/admin.php?view=export&dataset=requests|inquiries|careers`: Downloads RFC-4180 CSV protected against spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`).
- `POST /api/admin.php`: Supports `login`, `logout`, `triage`, `message`, `update_inquiry`, `delete_inquiry`, and `delete_career`.
