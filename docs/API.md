# API reference

Base URL: `/api` (the frontend proxies `/api/*` to the backend).

Authentication: `Authorization: Bearer <token>` on every endpoint except register,
login and health.

## Auth

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{email, full_name, password, role?, department_id?}` | 201; 409 on duplicate email |
| POST | `/auth/login` | `{email, password}` | returns `{access_token, token_type}` |
| GET | `/auth/me` | — | current user |

## Requests

| Method | Path | Notes |
|---|---|---|
| POST | `/requests` | create; body `{title, description, category_id, priority}` |
| GET | `/requests` | filters: `status, priority, category_id, department_id, assignee_id, mine, q, limit, offset` |
| GET | `/requests/{id}` | detail incl. comments, attachments, activities |
| PATCH | `/requests/{id}` | any of `title, description, priority, status, category_id, department_id, assignee_id` |
| POST | `/requests/{id}/comments` | `{body}` |
| GET | `/requests/{id}/activity` | audit trail |
| POST | `/requests/{id}/attachments` | multipart `file` |

Enums: `status` = `submitted|in_review|in_progress|answered|closed|rejected`;
`priority` = `low|medium|high|urgent`.

## Admin (role: admin)

| Method | Path |
|---|---|
| GET/POST | `/admin/departments` |
| PATCH | `/admin/departments/{id}` |
| GET/POST | `/admin/categories` |
| PATCH | `/admin/categories/{id}` |
| GET | `/admin/users` |
| PATCH | `/admin/users/{id}` |

## Insights

| Method | Path | Notes |
|---|---|---|
| GET | `/insights/dashboard` | counts by status/priority/category/department + recent |
| GET | `/insights/report` | filtered JSON list (manager/admin) |
| GET | `/insights/report.csv` | CSV export (manager/admin) |

## Visibility rules

| Role | Sees |
|---|---|
| requester | own requests only |
| agent | requests assigned to them, or in their department |
| manager, admin | all requests |

Modification: managers/admins may change anything; agents may act on their
requests; requesters may edit only while the status is `submitted`.

## Errors

| Code | Meaning |
|---|---|
| 400 | invalid input / unknown category |
| 401 | missing or invalid token |
| 403 | role or ownership not allowed |
| 404 | not found |
| 409 | duplicate email |
| 413 | attachment too large |
| 422 | schema validation failed |
| 429 | rate limit exceeded |
