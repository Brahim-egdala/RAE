import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"
AUTH_CREDENTIALS = ("admin@rae.gov.mr", "admin@rae.gov.mr")
TIMEOUT = 30

def test_view_organizations_reference_list():
    # Authenticate user to get token
    login_url = f"{BASE_URL}/api/auth/login"
    login_payload = {
        "email": AUTH_CREDENTIALS[0],
        "password": AUTH_CREDENTIALS[1]
    }
    try:
        login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_data = login_resp.json()
        assert "authToken" in login_data and isinstance(login_data["authToken"], str) and login_data["authToken"], "Auth token missing or invalid"

        auth_token = login_data["authToken"]
        headers = {
            "X-Auth-Token": auth_token
        }
        # Access organizations reference list
        orgs_url = f"{BASE_URL}/api/organizations"
        orgs_resp = requests.get(orgs_url, headers=headers, timeout=TIMEOUT)
        assert orgs_resp.status_code == 200, f"Failed to get organizations: {orgs_resp.status_code}"
        orgs_data = orgs_resp.json()
        assert isinstance(orgs_data, list), "Organizations response should be a list"
        # Optional: Check that each organization has essential fields
        for org in orgs_data:
            assert isinstance(org, dict), "Each organization item should be a dictionary"
            assert "id" in org, "Organization missing 'id'"
            assert "name" in org, "Organization missing 'name'"
            # The organizations should be selectable or browsable - no extra assertion here but checking presence

    finally:
        # Logout to invalidate session
        if 'auth_token' in locals():
            logout_url = f"{BASE_URL}/api/auth/logout"
            requests.post(logout_url, headers={"X-Auth-Token": auth_token}, timeout=TIMEOUT)

test_view_organizations_reference_list()