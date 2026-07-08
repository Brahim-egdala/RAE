import requests
from requests.auth import HTTPBasicAuth

def test_prevent_organization_creation_by_org_admin():
    base_url = "http://localhost:3000"
    login_url = f"{base_url}/api/auth/login"
    org_create_url = f"{base_url}/api/organizations"
    username = "admin@rae.gov.mr"
    password = "admin@rae.gov.mr"
    timeout = 30

    # Step 1: Authenticate to get the token (POST /api/auth/login)
    login_payload = {
        "username": username,
        "password": password
    }
    try:
        login_response = requests.post(
            login_url,
            json=login_payload,
            timeout=timeout
        )
        assert login_response.status_code == 200, f"Login failed with status code {login_response.status_code}"
        login_data = login_response.json()
        assert "authToken" in login_data, "authToken missing in login response"
        token = login_data["authToken"]

        headers = {
            "X-Auth-Token": token,
            "Content-Type": "application/json"
        }

        # Step 2: Attempt to create an organization as org admin, expect 403 forbidden
        org_payload = {
            "name": "High Privilege Organization Attempt",
            "description": "Test organization creation by org admin, which must be forbidden.",
            "isGlobal": True
        }

        create_resp = requests.post(
            org_create_url,
            headers=headers,
            json=org_payload,
            timeout=timeout
        )

        assert create_resp.status_code == 403, (
            f"Expected 403 Forbidden, got {create_resp.status_code} with response: {create_resp.text}"
        )

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_prevent_organization_creation_by_org_admin()
