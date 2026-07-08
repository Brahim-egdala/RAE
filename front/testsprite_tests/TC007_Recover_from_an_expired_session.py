import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
DASHBOARD_URL = f"{BASE_URL}/dashboard.html"

EMAIL = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30


def test_recover_from_expired_session():
    # Step 1: Login and obtain auth token
    try:
        response = requests.post(
            LOGIN_URL,
            json={"email": EMAIL, "password": PASSWORD},
            timeout=TIMEOUT
        )
        assert response.status_code == 200, f"Login failed: {response.status_code} {response.text}"
        token_data = response.json()
        token = token_data.get("authToken")
        assert token, "No authToken found in login response"
    except Exception as e:
        raise AssertionError(f"Login request failed: {e}")

    headers = {"X-Auth-Token": token}

    # Step 2: Logout to expire the session
    try:
        logout_response = requests.post(
            f"{BASE_URL}/api/auth/logout",
            headers=headers,
            timeout=TIMEOUT
        )
        assert logout_response.status_code == 200, f"Logout failed: {logout_response.status_code} {logout_response.text}"
    except Exception as e:
        raise AssertionError(f"Logout request failed: {e}")

    # Step 3: Access protected resource with expired token
    try:
        dashboard_response = requests.get(
            DASHBOARD_URL,
            headers=headers,
            timeout=TIMEOUT,
            allow_redirects=False
        )
        # Expect 401 Unauthorized or redirect to login page
        assert dashboard_response.status_code in (401, 302), (
            f"Expected 401 or redirect due to expired session, got "
            f"{dashboard_response.status_code}"
        )
        if dashboard_response.status_code == 302:
            location = dashboard_response.headers.get("Location", "")
            assert "login" in location.lower(), "Redirect location does not contain 'login'"
        elif dashboard_response.status_code == 401:
            json_resp = {}
            try:
                json_resp = dashboard_response.json()
            except Exception:
                pass
            msg = json_resp.get("message", "").lower() if json_resp else ""
            assert (
                "session invalid" in msg or "expired" in msg or "unauthorized" in msg
            ), f"401 response missing expected error message, got: {json_resp}"
    except Exception as e:
        raise AssertionError(f"Dashboard access with expired token failed: {e}")

    # Step 4: Verify user needs to sign in again by successful login with same credentials
    try:
        relogin_resp = requests.post(
            LOGIN_URL,
            json={"email": EMAIL, "password": PASSWORD},
            timeout=TIMEOUT
        )
        assert relogin_resp.status_code == 200, f"Re-login failed: {relogin_resp.status_code} {relogin_resp.text}"
        relogin_data = relogin_resp.json()
        relogin_token = relogin_data.get("authToken")
        assert relogin_token, "No authToken returned on re-login"
    except Exception as e:
        raise AssertionError(f"Re-login request failed: {e}")


test_recover_from_expired_session()
