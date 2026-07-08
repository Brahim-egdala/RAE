import requests

BASE_URL = "http://localhost:3000"
AUTH_CREDENTIALS = {
    "email": "admin@rae.gov.mr",
    "password": "admin@rae.gov.mr"
}
TIMEOUT = 30

def test_open_application_detail_page():
    session = requests.Session()
    try:
        # Step 1: Login to get auth token
        login_resp = session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": AUTH_CREDENTIALS["email"], "password": AUTH_CREDENTIALS["password"]},
            timeout=TIMEOUT
        )
        assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
        login_data = login_resp.json()
        assert "authToken" in login_data and isinstance(login_data["authToken"], str), "Auth token not found in login response"
        auth_token = login_data["authToken"]

        headers = {
            "X-Auth-Token": auth_token,
            "Accept": "application/json"
        }
        
        # Step 2: Get list of applications to pick one application id
        apps_resp = session.get(f"{BASE_URL}/api/apps", headers=headers, timeout=TIMEOUT)
        assert apps_resp.status_code == 200, f"Get apps failed with status {apps_resp.status_code}"
        apps_data = apps_resp.json()
        assert isinstance(apps_data, list) and len(apps_data) > 0, "No applications found to test detail view"

        app_id = None
        if isinstance(apps_data, list):
            for app in apps_data:
                if isinstance(app, dict) and "id" in app:
                    app_id = app["id"]
                    break
        assert app_id is not None, "No valid application id found in apps list"

        # Step 3: Get detail page for the selected application
        detail_resp = session.get(f"{BASE_URL}/api/apps/{app_id}", headers=headers, timeout=TIMEOUT)
        assert detail_resp.status_code == 200, f"Failed to open application detail page, status {detail_resp.status_code}"
        app_detail = detail_resp.json()
        assert isinstance(app_detail, dict), "Application detail response not a dict"
        assert app_detail.get("id") == app_id, "Application detail id does not match requested id"
        expected_fields = ["id", "name", "description", "organization", "dependencies", "technologies"]
        for field in expected_fields:
            assert field in app_detail, f"Expected field '{field}' missing in application detail"

    finally:
        session.close()

test_open_application_detail_page()
