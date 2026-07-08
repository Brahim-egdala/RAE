import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

# Credentials for the read-only user (assumed to exist)
READ_ONLY_USERNAME = "readonly@rae.gov.mr"
READ_ONLY_PASSWORD = "readonly@rae.gov.mr"

# Admin credentials for setup/cleanup
ADMIN_USERNAME = "admin@rae.gov.mr"
ADMIN_PASSWORD = "admin@rae.gov.mr"

def get_auth_token(username, password):
    url = f"{BASE_URL}/api/auth/login"
    payload = {
        "email": username,
        "password": password
    }
    req = requests.post(url, json=payload, timeout=TIMEOUT)
    req.raise_for_status()
    data = req.json()
    token = data.get("authToken")
    if not token:
        raise Exception("Auth token not found in login response")
    return token

def create_application(auth_token):
    url = f"{BASE_URL}/api/applications"
    headers = {
        "X-Auth-Token": auth_token,
        "Content-Type": "application/json"
    }
    # Minimal valid payload for app creation
    payload = {
        "name": "Test App for Unauthorized Delete",
        "description": "Temporary app created for test TC023"
    }
    resp = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
    resp.raise_for_status()
    return resp.json()

def get_application(auth_token, app_id):
    url = f"{BASE_URL}/api/applications/{app_id}"
    headers = {
        "X-Auth-Token": auth_token
    }
    resp = requests.get(url, headers=headers, timeout=TIMEOUT)
    return resp

def delete_application(auth_token, app_id):
    url = f"{BASE_URL}/api/applications/{app_id}"
    headers = {
        "X-Auth-Token": auth_token
    }
    resp = requests.delete(url, headers=headers, timeout=TIMEOUT)
    return resp

def test_prevent_unauthorized_application_deletion():
    # Get admin token to create an app
    admin_token = get_auth_token(ADMIN_USERNAME, ADMIN_PASSWORD)
    # Create a new application to test deletion on
    app = create_application(admin_token)
    app_id = app.get("id") or app.get("_id")
    assert app_id, "Failed to create application for test"

    # Get read-only user token
    read_only_token = get_auth_token(READ_ONLY_USERNAME, READ_ONLY_PASSWORD)

    try:
        # Attempt to delete the application using read-only user token
        del_resp = delete_application(read_only_token, app_id)

        # The read-only user must be prevented from deleting:
        # Expect 401 Unauthorized or 403 Forbidden
        assert del_resp.status_code in (401, 403), (
            f"Expected 401 or 403 but got {del_resp.status_code}"
        )

        # Check that the application still exists
        get_resp = get_application(admin_token, app_id)
        assert get_resp.status_code == 200, "Application should still be available after unauthorized delete attempt"

        app_data = get_resp.json()
        assert app_data.get("id") == app_id or app_data.get("_id") == app_id, "Application id mismatch on fetch after failed delete"

    finally:
        # Cleanup: delete the test app with admin rights
        delete_application(admin_token, app_id)


test_prevent_unauthorized_application_deletion()
