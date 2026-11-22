# Demo data

Created by `python -m scripts.seed`. The script is idempotent: existing
departments, categories and users are reused, and sample requests are only added
when the request table is empty.

## Accounts

Password for every account: `demo12345`

| Role | Email | Department |
|---|---|---|
| Requester | `user@demo.io` | — |
| Agent | `agent@demo.io` | Support |
| Manager | `manager@demo.io` | — |
| Admin | `admin@demo.io` | — |

## Departments

- Support — technical support and troubleshooting
- Sales — commercial and onboarding requests
- Finance — invoices, contracts and payments

## Categories

Hardware · Software · Access · Billing · Facilities · Other

## Sample requests

| Title | Category | Priority | Status | Department | Assignee |
|---|---|---|---|---|---|
| Laptop won't boot | Hardware | high | in progress | Support | agent@demo.io |
| Request Photoshop license | Software | medium | in review | Support | agent@demo.io |
| Invoice mismatch | Billing | urgent | submitted | Finance | — |
| New hire access | Access | medium | submitted | Support | — |
| Meeting room AC | Facilities | low | closed | Support | agent@demo.io |

Two of them include a comment, so the activity history is visible immediately.

## Suggested demo flow

1. Sign in as `user@demo.io` → submit a new request → watch it appear in the list.
2. Sign in as `manager@demo.io` → open the dashboard → assign the request to the
   Support department and to `agent@demo.io`.
3. Sign in as `agent@demo.io` → change status, add a comment, upload a file.
4. Sign in as `manager@demo.io` → export the CSV report.
5. Sign in as `admin@demo.io` → add a category, toggle one, change a user's role.
