import requests
import base64
import io

BASE_URL = "http://localhost:3000"
AUTH_USERNAME = "admin@rae.gov.mr"
AUTH_PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30


def get_auth_token():
    login_url = f"{BASE_URL}/api/auth/login"
    login_payload = {
        "email": AUTH_USERNAME,
        "password": AUTH_PASSWORD
    }
    resp = requests.post(login_url, json=login_payload, timeout=TIMEOUT)
    resp.raise_for_status()
    data = resp.json()
    token = data.get("authToken")
    assert token, "Auth token not found in login response"
    return token


def create_application(token):
    create_app_url = f"{BASE_URL}/api/apps"
    headers = {
        "X-Auth-Token": token,
        "Content-Type": "application/json"
    }

    # Minimal valid application data for creation
    app_data = {
        "name": "Test Application for Logo Upload",
        "organizationId": None,  # Will try to fetch org to assign if possible
        "description": "App created for TC008 to test logo upload"
    }

    # Attempt to get organization list to assign one orgId
    orgs_resp = requests.get(f"{BASE_URL}/api/organizations", timeout=TIMEOUT)
    orgs_resp.raise_for_status()
    orgs_list = orgs_resp.json()
    if isinstance(orgs_list, list) and orgs_list:
        # Use first active organization id
        for org in orgs_list:
            if org.get("active", True) and org.get("id"):
                app_data["organizationId"] = org["id"]
                break
    if not app_data["organizationId"]:
        # fallback to None if no org available
        app_data["organizationId"] = None

    resp = requests.post(create_app_url, json=app_data, headers=headers, timeout=TIMEOUT)
    resp.raise_for_status()
    assert resp.status_code == 201, "Application creation failed"
    return resp.json()


def upload_logo(token, app_id):
    upload_url = f"{BASE_URL}/api/apps/{app_id}/logo"
    headers = {
        "X-Auth-Token": token
    }

    # Small sample image binary (PNG header + minimal content)
    sample_png = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
        b"\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
        b"\x00\x00\x00\x0bIDATx\x9cc```\x00\x00\x00\x04\x00\x01"
        b"\xe2!\xbc\x33\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    files = {
        "logo": ("logo.png", io.BytesIO(sample_png), "image/png")
    }
    resp = requests.post(upload_url, headers=headers, files=files, timeout=TIMEOUT)
    resp.raise_for_status()
    data = resp.json()
    # Expect that response includes updated app data with logo path or similar
    assert "logo" in data or "logoPath" in data or "logo_url" in data or "logoId" in data, "Logo upload response missing logo info"
    return data


def get_application_detail(token, app_id):
    detail_url = f"{BASE_URL}/api/apps/{app_id}"
    headers = {
        "X-Auth-Token": token
    }
    resp = requests.get(detail_url, headers=headers, timeout=TIMEOUT)
    resp.raise_for_status()
    data = resp.json()
    return data


def delete_application(token, app_id):
    del_url = f"{BASE_URL}/api/apps/{app_id}"
    headers = {
        "X-Auth-Token": token
    }
    resp = requests.delete(del_url, headers=headers, timeout=TIMEOUT)
    # Accept 200 or 204 as success for delete
    assert resp.status_code in (200, 204), "Failed to delete the application"


def test_add_logo_to_application():
    token = get_auth_token()
    app = None
    try:
        app = create_application(token)
        app_id = app.get("id")
        assert app_id, "Created application missing 'id'"
        upload_resp = upload_logo(token, app_id)
        # Optionally verify logo info in response is consistent with updated app detail
        updated_app = get_application_detail(token, app_id)
        logo_keys = ["logo", "logoPath", "logo_url", "logoId"]
        assert any(key in updated_app for key in logo_keys), "Updated application details do not show logo info"
    finally:
        if app and "id" in app:
            try:
                delete_application(token, app["id"])
            except Exception:
                pass


test_add_logo_to_application()