import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
APPS_URL = f"{BASE_URL}/api/apps"
TIMEOUT = 30

username = "admin@rae.gov.mr"
password = "admin@rae.gov.mr"

def test_update_application_dependencies_and_technologies():
    session = requests.Session()
    # Authenticate and obtain token
    login_payload = {"username": username, "password": password}
    login_response = session.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
    assert login_response.status_code == 200, f"Login failed: {login_response.text}"
    auth_data = login_response.json()
    assert "authToken" in auth_data, "Auth token missing in login response"
    token = auth_data["authToken"]

    headers = {
        "X-Auth-Token": token,
        "Content-Type": "application/json"
    }

    app_id = None
    created_app = None
    try:
        # Create a new application to edit
        create_payload = {
            "name": "Test App for Dependency Update",
            "organizationId": None,  # Use default or null if optional, else fetch an org
            "description": "Initial description",
            "dependencies": ["serviceA", "serviceB"],
            "technologies": ["Python", "React"],
            "version": "1.0.0"
        }
        # To fetch a valid organizationId for creation, list orgs (optional fallback)
        # Attempt to get at least one organizationId from /api/organizations (if needed)
        orgs_resp = session.get(f"{BASE_URL}/api/organizations", headers=headers, timeout=TIMEOUT)
        assert orgs_resp.status_code == 200, f"Failed to get organizations: {orgs_resp.text}"
        orgs = orgs_resp.json()
        if isinstance(orgs, list) and len(orgs) > 0:
            create_payload["organizationId"] = orgs[0].get("id")
        else:
            # If no orgs available, cannot create properly; fail the test
            assert False, "No organizations available to assign to application"

        create_resp = session.post(APPS_URL, headers=headers, json=create_payload, timeout=TIMEOUT)
        assert create_resp.status_code == 201, f"Application creation failed: {create_resp.text}"
        created_app = create_resp.json()
        app_id = created_app.get("id")
        assert app_id is not None, "Created application ID missing"

        # Prepare update payload: modify dependencies and technologies
        update_payload = {
            "dependencies": ["serviceX", "serviceY", "serviceZ"],
            "technologies": ["Go", "Vue.js"]
        }

        update_resp = session.put(f"{APPS_URL}/{app_id}", headers=headers, json=update_payload, timeout=TIMEOUT)
        assert update_resp.status_code == 200, f"Update application failed: {update_resp.text}"
        updated_app = update_resp.json()
        # Confirm updated dependencies and technologies in response
        assert updated_app.get("dependencies") == update_payload["dependencies"], "Dependencies not updated correctly"
        assert updated_app.get("technologies") == update_payload["technologies"], "Technologies not updated correctly"

        # Retrieve the application detail and confirm the changes persist
        detail_resp = session.get(f"{APPS_URL}/{app_id}", headers=headers, timeout=TIMEOUT)
        assert detail_resp.status_code == 200, f"Fetch application detail failed: {detail_resp.text}"
        detail_data = detail_resp.json()
        assert detail_data.get("dependencies") == update_payload["dependencies"], "Dependencies mismatch in detail view"
        assert detail_data.get("technologies") == update_payload["technologies"], "Technologies mismatch in detail view"

    finally:
        # Clean up: delete the created application if exists
        if app_id:
            del_resp = session.delete(f"{APPS_URL}/{app_id}", headers=headers, timeout=TIMEOUT)
            # Accept 200 or 204 as success for delete, else warn but do not fail test
            assert del_resp.status_code in (200, 204), f"Cleanup failed deleting app: {del_resp.text}"

test_update_application_dependencies_and_technologies()
