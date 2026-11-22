"""Request lifecycle, permissions, comments, activity and attachments."""

from app.models.models import RequestStatus, Role


def _create_request(client, category_id, token, title="Printer is broken"):
    return client.post(
        "/requests",
        json={
            "title": title,
            "description": "It smells like burning plastic.",
            "category_id": str(category_id),
            "priority": "high",
        },
        headers={"Authorization": f"Bearer {token}"},
    )


def test_create_request_assigns_ticket(client, make_user, make_category):
    from app.core import security

    requester = make_user("req@example.com")
    category = make_category("Hardware")
    response = _create_request(
        client, category.id, security.create_access_token(str(requester.id))
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["ticket"].startswith("REQ-")
    assert body["status"] == "submitted"
    assert body["priority"] == "high"


def test_requester_only_sees_own_requests(client, make_user, make_category):
    from app.core import security

    alice = make_user("alice@example.com")
    bob = make_user("bob@example.com")
    category = make_category("Software")
    token_a = security.create_access_token(str(alice.id))
    token_b = security.create_access_token(str(bob.id))

    _create_request(client, category.id, token_a, title="Alice issue")
    _create_request(client, category.id, token_b, title="Bob issue")

    alice_list = client.get("/requests", headers={"Authorization": f"Bearer {token_a}"})
    assert alice_list.status_code == 200
    assert alice_list.json()["total"] == 1
    assert alice_list.json()["items"][0]["title"] == "Alice issue"


def test_other_requester_cannot_view_detail(client, make_user, make_category):
    from app.core import security

    alice = make_user("alice2@example.com")
    bob = make_user("bob2@example.com")
    category = make_category("Network")
    token_a = security.create_access_token(str(alice.id))
    token_b = security.create_access_token(str(bob.id))

    created = _create_request(client, category.id, token_a)
    request_id = created.json()["id"]

    forbidden = client.get(
        f"/requests/{request_id}", headers={"Authorization": f"Bearer {token_b}"}
    )
    assert forbidden.status_code == 403


def test_manager_can_update_status_and_assign(client, make_user, make_category,
                                              make_department):
    from app.core import security

    manager = make_user("mgr@example.com", role=Role.manager)
    agent = make_user("agent@example.com", role=Role.agent)
    department = make_department("Support")
    category = make_category("Access")
    requester = make_user("cust@example.com")

    created = _create_request(
        client, category.id, security.create_access_token(str(requester.id))
    )
    request_id = created.json()["id"]
    token = security.create_access_token(str(manager.id))

    response = client.patch(
        f"/requests/{request_id}",
        json={
            "status": "in_progress",
            "department_id": str(department.id),
            "assignee_id": str(agent.id),
        },
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["status"] == "in_progress"
    assert body["department_id"] == str(department.id)
    assert body["assignee_id"] == str(agent.id)


def test_comment_is_recorded_with_activity(client, make_user, make_category):
    from app.core import security

    requester = make_user("commenter@example.com")
    category = make_category("Billing")
    token = security.create_access_token(str(requester.id))
    request_id = _create_request(client, category.id, token).json()["id"]

    comment = client.post(
        f"/requests/{request_id}/comments",
        json={"body": "Any update on this?"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert comment.status_code == 201, comment.text

    detail = client.get(
        f"/requests/{request_id}", headers={"Authorization": f"Bearer {token}"}
    ).json()
    assert len(detail["comments"]) == 1
    assert detail["comments"][0]["body"] == "Any update on this?"
    actions = [entry["action"] for entry in detail["activities"]]
    assert "created" in actions
    assert "commented" in actions


def test_attachment_upload_and_listing(client, make_user, make_category, tmp_path):
    from app.core import security

    requester = make_user("attach@example.com")
    category = make_category("Other")
    token = security.create_access_token(str(requester.id))
    request_id = _create_request(client, category.id, token).json()["id"]

    response = client.post(
        f"/requests/{request_id}/attachments",
        files={"file": ("note.txt", b"hello world", "text/plain")},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 201, response.text
    assert response.json()["filename"] == "note.txt"
    assert response.json()["size"] == len(b"hello world")


def test_filter_by_status(client, make_user, make_category):
    from app.core import security

    manager = make_user("filter-mgr@example.com", role=Role.manager)
    requester = make_user("filter-req@example.com")
    category = make_category("Facilities")
    token_req = security.create_access_token(str(requester.id))
    request_id = _create_request(client, category.id, token_req).json()["id"]
    token_mgr = security.create_access_token(str(manager.id))
    client.patch(
        f"/requests/{request_id}",
        json={"status": "closed"},
        headers={"Authorization": f"Bearer {token_mgr}"},
    )

    closed = client.get(
        "/requests?status=closed", headers={"Authorization": f"Bearer {token_mgr}"}
    )
    assert closed.json()["total"] == 1

    open_requests = client.get(
        "/requests?status=submitted", headers={"Authorization": f"Bearer {token_mgr}"}
    )
    assert open_requests.json()["total"] == 0


def test_invalid_status_value_is_422(client, make_user):
    from app.core import security

    manager = make_user("bad-status@example.com", role=Role.manager)
    response = client.get(
        "/requests?status=bogus",
        headers={"Authorization": f"Bearer {security.create_access_token(str(manager.id))}"},
    )
    assert response.status_code == 422
