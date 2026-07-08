import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30


def test_block_unauthorized_user_creation_across_roles():
    # First, login as ORG_ADMIN to get auth token
    login_url = f"{BASE_URL}/api/auth/login"
    login_payload = {
        "email": "admin@rae.gov.mr",
        "password": "Password123!"
    }
    try:
        login_resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Login request failed: {e}"

    assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
    try:
        login_json = login_resp.json()
        auth_token = login_json.get("authToken")
        assert auth_token, "No authToken received on login"
    except Exception as e:
        assert False, f"Login JSON parse error or missing authToken: {e}"

    headers = {
        "Content-Type": "application/json",
        "X-Auth-Token": auth_token
    }
    url = f"{BASE_URL}/api/users"

    # Payload: Attempt to create a GLOBAL_ADMIN user while authenticated as ORG_ADMIN
    payload = {
        "email": "unauthorized.globaladmin@rae.gov.mr",
        "password": "StrongP@ssw0rd!",
        "role": "GLOBAL_ADMIN",
        "firstName": "Unauthorized",
        "lastName": "GlobalAdmin"
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to create user failed: {e}"

    # Assert that creation is forbidden
    assert response.status_code == 403, f"Expected 403 Forbidden but got {response.status_code}"
    # Optionally check error message
    try:
        json_resp = response.json()
        error_message = json_resp.get("error") or json_resp.get("message") or ""
        assert "forbidden" in error_message.lower() or "not authorized" in error_message.lower() or "permission" in error_message.lower()
    except Exception:
        # If no json or no error field, skip message assert
        pass


test_block_unauthorized_user_creation_across_roles()
