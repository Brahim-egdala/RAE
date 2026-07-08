import requests

def test_open_applications_list_after_sign_in():
    base_url = "http://localhost:3000"
    login_url = f"{base_url}/api/auth/login"
    apps_list_url = f"{base_url}/apps.html"
    username = "admin@rae.gov.mr"
    password = "admin@rae.gov.mr"
    timeout = 30

    try:
        # Step 1: Sign in with valid credentials
        login_payload = {
            "username": username,
            "password": password
        }
        login_headers = {
            "Content-Type": "application/json"
        }
        login_response = requests.post(login_url, json=login_payload, headers=login_headers, timeout=timeout)
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        login_data = login_response.json()
        assert "authToken" in login_data, "Auth token not found in login response"
        auth_token = login_data["authToken"]

        # Step 2: Access the applications list page with the obtained token
        apps_headers = {
            "X-Auth-Token": auth_token
        }
        apps_response = requests.get(apps_list_url, headers=apps_headers, timeout=timeout)
        assert apps_response.status_code == 200, f"Failed to access applications list: {apps_response.status_code}"

        # Validate content includes indications of applications list
        content = apps_response.text.lower()
        # Check likely content indicators for applications list page
        assert ("applications" in content or "app" in content), "Applications list content not found in response"

    except requests.RequestException as e:
        assert False, f"RequestException encountered: {e}"

test_open_applications_list_after_sign_in()
