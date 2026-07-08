import requests

BASE_URL = "http://localhost:3000"
AUTH_EMAIL = "admin@rae.gov.mr"
AUTH_PASSWORD = "adminPass123"
TIMEOUT = 30


def test_edit_existing_organization():
    session = requests.Session()

    # Step 0: Authenticate to get token
    login_payload = {
        "email": AUTH_EMAIL,
        "password": AUTH_PASSWORD
    }
    login_resp = session.post(
        f"{BASE_URL}/api/auth/login",
        json=login_payload,
        timeout=TIMEOUT
    )
    assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
    login_data = login_resp.json()
    auth_token = login_data.get("authToken")
    assert auth_token, "Auth token not found in login response"

    headers = {
        "Content-Type": "application/json",
        "X-Auth-Token": auth_token
    }

    # Step 1: Create a new organization to ensure we have one to update
    create_payload = {
        "name": "Test Organization TC012",
        "description": "Initial description for test organization.",
        "active": True
    }

    org_id = None
    try:
        create_resp = session.post(
            f"{BASE_URL}/api/organizations",
            json=create_payload,
            headers=headers,
            timeout=TIMEOUT
        )
        assert create_resp.status_code == 201, f"Failed to create organization: {create_resp.text}"
        org_data = create_resp.json()
        org_id = org_data.get("id")
        assert org_id is not None, "Created organization ID is missing"

        # Step 2: Update the organization
        update_payload = {
            "name": "Test Organization TC012 - Updated",
            "description": "Updated description for test organization.",
            "active": True
        }
        update_resp = session.patch(
            f"{BASE_URL}/api/organizations/{org_id}",
            json=update_payload,
            headers=headers,
            timeout=TIMEOUT
        )
        assert update_resp.status_code == 200, f"Failed to update organization: {update_resp.text}"
        updated_org = update_resp.json()
        assert updated_org.get("name") == update_payload["name"], "Organization name was not updated correctly"
        assert updated_org.get("description") == update_payload["description"], "Organization description was not updated correctly"

        # Step 3: Retrieve organizations list and confirm updated org is present with updated values
        list_resp = session.get(
            f"{BASE_URL}/api/organizations",
            headers=headers,
            timeout=TIMEOUT
        )
        assert list_resp.status_code == 200, f"Failed to get organization list: {list_resp.text}"
        org_list = list_resp.json()
        # Find the updated organization in the list
        found_org = next((o for o in org_list if o.get("id") == org_id), None)
        assert found_org is not None, "Updated organization not found in the organization list"
        assert found_org.get("name") == update_payload["name"], "Organization name in list does not match updated name"
        assert found_org.get("description") == update_payload["description"], "Organization description in list does not match updated description"
        assert found_org.get("active") is True, "Organization active status changed unexpectedly"

    finally:
        # Cleanup: delete the created organization
        if org_id:
            del_resp = session.delete(
                f"{BASE_URL}/api/organizations/{org_id}",
                headers=headers,
                timeout=TIMEOUT
            )
            # Deletion might mark inactive or physically delete, allow 200 or 204
            assert del_resp.status_code in (200, 204), f"Failed to delete organization during cleanup: {del_resp.text}"


test_edit_existing_organization()
