"""Dashboard, reporting and admin access control."""

from app.models.models import Role


def _seed(client, make_user, make_category):
    from app.core import security

    manager = make_user("dash-mgr@example.com", role=Role.manager)
    requester = make_user("dash-req@example.com")
    category = make_category("General")
    token = security.create_access_token(str(requester.id))
    ids = []
    for index in range(3):
        created = client.post(
            "/requests",
            json={
                "title": f"Request {index}",
                "description": "demo",
                "category_id": str(category.id),
                "priority": "medium",
            },
            headers={"Authorization": f"Bearer {token}"},
        )
        ids.append(created.json()["id"])
    return manager, token, ids


def test_dashboard_counts_requests(client, make_user, make_category):
    manager, _, ids = _seed(client, make_user, make_category)
    from app.core import security

    response = client.get(
        "/insights/dashboard",
        headers={"Authorization": f"Bearer {security.create_access_token(str(manager.id))}"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 3
    assert body["open_total"] == 3
    assert {"key": "submitted", "count": 3} in body["by_status"]
    assert any(bucket["key"] == "General" for bucket in body["by_category"])


def test_report_csv_requires_manager(client, make_user, make_category):
    manager, requester_token, _ = _seed(client, make_user, make_category)
    from app.core import security

    forbidden = client.get(
        "/insights/report.csv",
        headers={"Authorization": f"Bearer {requester_token}"},
    )
    assert forbidden.status_code == 403

    allowed = client.get(
        "/insights/report.csv",
        headers={"Authorization": f"Bearer {security.create_access_token(str(manager.id))}"},
    )
    assert allowed.status_code == 200
    assert allowed.text.splitlines()[0].startswith("ticket,title,status")


def test_admin_endpoints_require_admin_role(client, make_user):
    from app.core import security

    manager = make_user("not-admin@example.com", role=Role.manager)
    response = client.get(
        "/admin/departments",
        headers={"Authorization": f"Bearer {security.create_access_token(str(manager.id))}"},
    )
    assert response.status_code == 403


def test_admin_can_create_category(client, make_user):
    from app.core import security

    admin = make_user("admin-cat@example.com", role=Role.admin)
    response = client.post(
        "/admin/categories",
        json={"name": "Security", "description": "Access and security"},
        headers={"Authorization": f"Bearer {security.create_access_token(str(admin.id))}"},
    )
    assert response.status_code == 201, response.text
    assert response.json()["name"] == "Security"


def test_unauthenticated_requests_are_rejected(client):
    assert client.get("/requests").status_code == 401
    assert client.get("/insights/dashboard").status_code == 401
