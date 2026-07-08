import requests
from requests.auth import HTTPBasicAuth

BASE_URL = "http://localhost:3000"
USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin123"
TIMEOUT = 30


def test_stay_signed_in_across_protected_pages():
    session = requests.Session()
    try:
        # Step 1: Login and get auth token
        login_url = f"{BASE_URL}/api/auth/login"
        login_payload = {
            "email": USERNAME,
            "password": PASSWORD
        }
        login_resp = session.post(login_url, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, "Login failed"
        login_data = login_resp.json()
        assert "authToken" in login_data, "No auth token received"
        auth_token = login_data["authToken"]

        # Use session headers for subsequent calls
        session.headers.update({"X-Auth-Token": auth_token})

        # Step 2: GET dashboard page, expect 200 and content that indicates dashboard loaded
        dashboard_url = f"{BASE_URL}/dashboard.html"
        dashboard_resp = session.get(dashboard_url, timeout=TIMEOUT)
        assert dashboard_resp.status_code == 200, "Dashboard access failed"
        dashboard_text = dashboard_resp.text.lower()
        # Check for some known dashboard related textual content presence
        assert ("dashboard" in dashboard_text or "overview" in dashboard_text), "Dashboard content missing"

        # Step 3: GET apps list page, expect 200 and apps list content
        apps_url = f"{BASE_URL}/apps.html"
        apps_resp = session.get(apps_url, timeout=TIMEOUT)
        assert apps_resp.status_code == 200, "Apps list access failed"
        apps_text = apps_resp.text.lower()
        assert ("application" in apps_text or "apps" in apps_text), "Apps list content missing"

        # Step 4: GET an application detail page from apps list
        # We need to get an application ID from the protected API to open its detail page.
        # Get list of applications via API: /api/apps (assuming such an endpoint exists, based on Apps Management)
        apps_api_url = f"{BASE_URL}/api/apps"
        apps_api_resp = session.get(apps_api_url, timeout=TIMEOUT)
        assert apps_api_resp.status_code == 200, "Apps API call failed"
        apps_list = apps_api_resp.json()
        assert isinstance(apps_list, list) and len(apps_list) > 0, "No applications found"

        # Select first application id to open detail page
        app_id = apps_list[0].get("id") or apps_list[0].get("uuid") or apps_list[0].get("applicationId")
        assert app_id, "Application ID missing"

        # Get app detail page
        app_detail_url = f"{BASE_URL}/app_detail.html?id={app_id}"
        app_detail_resp = session.get(app_detail_url, timeout=TIMEOUT)
        assert app_detail_resp.status_code == 200, "Application detail page access failed"
        app_detail_text = app_detail_resp.text.lower()
        # Confirm some expected content in app detail page (like app name or description)
        expected_name = apps_list[0].get("name") or apps_list[0].get("appName")
        if expected_name:
            assert expected_name.lower() in app_detail_text, "Application name not found in detail page"
        else:
            assert "application" in app_detail_text, "App detail content missing"

    finally:
        session.close()


test_stay_signed_in_across_protected_pages()
