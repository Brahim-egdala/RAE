import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
APPS_URL = f"{BASE_URL}/api/apps"
APP_DETAIL_URL = f"{BASE_URL}/api/apps/{{app_id}}"

USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"


def test_create_and_save_new_application():
    session = requests.Session()
    try:
        # Login to get auth token
        login_resp = session.post(
            LOGIN_URL,
            json={"username": USERNAME, "password": PASSWORD},
            timeout=30,
        )
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        token = login_data.get("authToken")
        assert token, "Auth token not found in login response"

        headers = {
            "X-Auth-Token": token,
            "Content-Type": "application/json"
        }

        # Define new application data with org scope and core metadata
        new_app_data = {
            "name": "Test Application TC003",
            "description": "Test application created by TC003 test case",
            "organization_id": 1,
            "scope": "organization",
            "metadata": {
                "version": "1.0",
                "owner": "Global Admin",
                "tags": ["test", "automation"]
            }
        }

        # Create new application via POST
        create_resp = session.post(
            APPS_URL,
            headers=headers,
            json=new_app_data,
            timeout=30,
        )
        assert create_resp.status_code == 201, f"Failed to create app: {create_resp.text}"
        created_app = create_resp.json()
        app_id = created_app.get("id")
        assert app_id, "Created application ID not returned"

        # Retrieve the saved detail view of the new application
        detail_resp = session.get(
            APP_DETAIL_URL.format(app_id=app_id),
            headers=headers,
            timeout=30,
        )
        assert detail_resp.status_code == 200, f"Failed to get app detail: {detail_resp.text}"
        detail_data = detail_resp.json()

        # Confirm that detail data matches created application data
        assert detail_data.get("id") == app_id, "Application ID mismatch"
        assert detail_data.get("name") == new_app_data["name"], "Application name mismatch"
        assert detail_data.get("description") == new_app_data["description"], "Application description mismatch"
        assert detail_data.get("organization_id") == new_app_data["organization_id"], "Application organization_id mismatch"
        assert detail_data.get("scope") == new_app_data["scope"], "Application scope mismatch"

    finally:
        # Cleanup: delete the created application if it exists
        if 'app_id' in locals():
            delete_resp = session.delete(
                APP_DETAIL_URL.format(app_id=app_id),
                headers={"X-Auth-Token": token},
                timeout=30,
            )
            assert delete_resp.status_code in (200, 204), f"Failed to delete app: {delete_resp.status_code} {delete_resp.text}"


test_create_and_save_new_application()
