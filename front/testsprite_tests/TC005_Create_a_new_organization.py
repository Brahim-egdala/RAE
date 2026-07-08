import requests

BASE_URL = "http://localhost:3000"
AUTH_EMAIL = "admin@rae.gov.mr"
AUTH_PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30

def test_create_new_organization():
    session = requests.Session()
    try:
        # Authenticate to get token
        login_url = f"{BASE_URL}/api/auth/login"
        login_payload = {
            "email": AUTH_EMAIL,
            "password": AUTH_PASSWORD
        }
        login_resp = session.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        assert "token" in login_data, "token missing in login response"
        auth_token = login_data["token"]

        headers = {
            "X-Auth-Token": auth_token,
            "Content-Type": "application/json"
        }

        # Create new organization
        org_url = f"{BASE_URL}/api/organizations"

        org_payload = {
            "name": "Test Organization TC005",
            "description": "Organization created during test TC005",
            "active": True
        }

        create_resp = session.post(org_url, json=org_payload, headers=headers, timeout=TIMEOUT)
        assert create_resp.status_code == 201, f"Organization creation failed: {create_resp.text}"
        org_response_data = create_resp.json()
        assert "id" in org_response_data, "Created organization ID missing"
        created_org_id = org_response_data["id"]

        # Verify the organization appears in the list
        list_resp = session.get(org_url, headers=headers, timeout=TIMEOUT)
        assert list_resp.status_code == 200, f"Failed to get organizations list: {list_resp.text}"
        org_list = list_resp.json()
        assert any(org.get("id") == created_org_id for org in org_list), "Created organization not found in list"

    finally:
        # Cleanup: Delete the created organization
        if 'created_org_id' in locals():
            delete_url = f"{BASE_URL}/api/organizations/{created_org_id}"
            delete_resp = session.delete(delete_url, headers={"X-Auth-Token": auth_token}, timeout=TIMEOUT)
            assert delete_resp.status_code == 200 or delete_resp.status_code == 204, "Failed to delete test organization"


test_create_new_organization()
