import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
DASHBOARD_URL = f"{BASE_URL}/dashboard.html"
TIMEOUT = 30
USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"


def test_restore_dashboard_after_missing_session():
    # Step 1: Login to get a valid auth token
    login_payload = {"email": USERNAME, "password": PASSWORD}
    headers = {"Content-Type": "application/json"}
    try:
        login_resp = requests.post(
            LOGIN_URL, json=login_payload, headers=headers, timeout=TIMEOUT
        )
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        assert "authToken" in login_data, "authToken missing in login response"
        auth_token = login_data["authToken"]
    except Exception as e:
        raise AssertionError(f"Login request failed: {e}")

    # Step 2: Access dashboard with valid token - expect 200
    headers_with_token = {"X-Auth-Token": auth_token}
    try:
        dashboard_resp = requests.get(
            DASHBOARD_URL, headers=headers_with_token, timeout=TIMEOUT
        )
        assert dashboard_resp.status_code == 200, "Dashboard not accessible with valid session"
        assert "Dashboard overview" in dashboard_resp.text or len(dashboard_resp.text) > 0, "Dashboard content empty"
    except Exception as e:
        raise AssertionError(f"Failed to access dashboard with valid session: {e}")

    # Step 3: Access dashboard without any auth token - expect 401 Unauthorized or redirect to login
    try:
        dashboard_resp_no_token = requests.get(
            DASHBOARD_URL, timeout=TIMEOUT, allow_redirects=False
        )
        assert (
            dashboard_resp_no_token.status_code == 401
            or (300 <= dashboard_resp_no_token.status_code < 400
                and "location" in dashboard_resp_no_token.headers
                and ("/login" in dashboard_resp_no_token.headers["location"]
                     or "/auth" in dashboard_resp_no_token.headers["location"]))
        ), f"Unexpected response for missing session: {dashboard_resp_no_token.status_code} {dashboard_resp_no_token.headers.get('location')}"
    except Exception as e:
        raise AssertionError(f"Failed to access dashboard without session: {e}")


test_restore_dashboard_after_missing_session()
