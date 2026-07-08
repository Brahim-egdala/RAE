import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
LOGOUT_ENDPOINT = "/api/auth/logout"
DASHBOARD_PATH = "/dashboard.html"

USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30


def test_log_out_and_require_login_again():
    # Step 1: Log in and get auth token
    login_url = BASE_URL + LOGIN_ENDPOINT
    login_payload = {"username": USERNAME, "password": PASSWORD}
    login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
    assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
    login_data = login_resp.json()
    assert "token" in login_data, "token missing in login response"
    auth_token = login_data["token"]

    headers_auth = {"X-Auth-Token": auth_token}

    try:
        # Step 2: Access a protected resource (dashboard) with auth token - expect 200
        dashboard_url = BASE_URL + DASHBOARD_PATH
        dashboard_resp = requests.get(dashboard_url, headers=headers_auth, timeout=TIMEOUT)
        assert dashboard_resp.status_code == 200, "Access to dashboard failed with valid token"

        # Step 3: Log out with auth token
        logout_url = BASE_URL + LOGOUT_ENDPOINT
        logout_resp = requests.post(logout_url, headers=headers_auth, timeout=TIMEOUT)
        assert logout_resp.status_code == 200, f"Logout failed: {logout_resp.text}"

        # Step 4: Access the protected resource again with the same token - expect 401
        dashboard_resp_after_logout = requests.get(dashboard_url, headers=headers_auth, timeout=TIMEOUT)
        assert dashboard_resp_after_logout.status_code == 401, (
            "Access to dashboard should be unauthorized after logout"
        )
    finally:
        # No persistent resource to clean up for this test case
        pass


test_log_out_and_require_login_again()
