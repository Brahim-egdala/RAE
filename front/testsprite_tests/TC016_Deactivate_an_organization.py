import requests

BASE_URL = "http://localhost:3000"
AUTH_USERNAME = "admin@rae.gov.mr"
AUTH_PASSWORD = "adminpassword"
TIMEOUT = 30

def test_deactivate_organization():
    session = requests.Session()
    headers = {}
    # Authenticate and get token
    login_url = f"{BASE_URL}/api/auth/login"
    login_payload = {
        "email": AUTH_USERNAME,
        "password": AUTH_PASSWORD
    }

    try:
        login_resp = session.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        token = login_resp.json().get("authToken")
        assert token, "Auth token not found in login response"
        headers = {"X-Auth-Token": token}

        # Create a new organization to deactivate (since no org id provided)
        org_create_url = f"{BASE_URL}/api/organizations"
        new_org_data = {
            "name": "Test Organization for Deactivation",
            "description": "Temporary organization for TC016",
            "active": True
        }
        create_resp = session.post(org_create_url, json=new_org_data, headers=headers, timeout=TIMEOUT)
        assert create_resp.status_code == 201, f"Organization creation failed with status {create_resp.status_code}"
        org = create_resp.json()
        org_id = org.get("id")
        assert org_id, "Created organization has no ID"

        try:
            # Deactivate the organization using PATCH
            deactivate_url = f"{BASE_URL}/api/organizations/{org_id}"
            deactivate_payload = {"active": False}
            patch_resp = session.patch(deactivate_url, json=deactivate_payload, headers=headers, timeout=TIMEOUT)
            assert patch_resp.status_code == 200, f"Deactivation PATCH failed with status {patch_resp.status_code}"

            # Verify the organization is marked inactive in the organization list
            list_url = f"{BASE_URL}/api/organizations"
            list_resp = session.get(list_url, headers=headers, timeout=TIMEOUT)
            assert list_resp.status_code == 200, f"Failed to retrieve organization list with status {list_resp.status_code}"
            orgs = list_resp.json()
            found_org = next((o for o in orgs if o.get("id") == org_id), None)
            assert found_org is not None, "Deactivated organization not found in list"
            assert not found_org.get("active", True), "Organization is not marked inactive after deactivation"

        finally:
            # Clean up: delete the created organization
            delete_resp = session.delete(deactivate_url, headers=headers, timeout=TIMEOUT)
            assert delete_resp.status_code in (200, 204), f"Failed to delete organization with status {delete_resp.status_code}"

    finally:
        # Logout to clean session
        logout_url = f"{BASE_URL}/api/auth/logout"
        session.post(logout_url, headers=headers, timeout=TIMEOUT)

test_deactivate_organization()
