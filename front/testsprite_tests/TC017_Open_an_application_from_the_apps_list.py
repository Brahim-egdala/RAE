import requests

BASE_URL = "http://localhost:3000"
LOGIN_URL = f"{BASE_URL}/api/auth/login"
APPS_LIST_URL = f"{BASE_URL}/api/apps"
APP_DETAIL_URL_TEMPLATE = f"{BASE_URL}/api/apps/{{app_id}}"

USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30

def test_open_application_from_apps_list():
    # Step 1: Authenticate and obtain token
    login_payload = {
        "username": USERNAME,
        "password": PASSWORD
    }
    try:
        login_resp = requests.post(LOGIN_URL, json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        assert "authToken" in login_data, "authToken missing in login response"
        auth_token = login_data["authToken"]
    except Exception as e:
        assert False, f"Exception during login: {e}"

    headers = {
        "X-Auth-Token": auth_token
    }

    # Step 2: Retrieve apps list
    try:
        apps_resp = requests.get(APPS_LIST_URL, headers=headers, timeout=TIMEOUT)
        assert apps_resp.status_code == 200, f"Failed to get apps list: {apps_resp.text}"
        apps_data = apps_resp.json()
        assert isinstance(apps_data, list), "Apps list response is not a list"
        assert len(apps_data) > 0, "Apps list is empty, cannot open an application"
        app = apps_data[0]
        assert "id" in app, "App record missing 'id'"
    except Exception as e:
        assert False, f"Exception fetching apps list or validating data: {e}"

    # Step 3: Open application detail view
    app_id = app["id"]
    app_detail_url = APP_DETAIL_URL_TEMPLATE.format(app_id=app_id)
    try:
        detail_resp = requests.get(app_detail_url, headers=headers, timeout=TIMEOUT)
        assert detail_resp.status_code == 200, f"Failed to get app detail: {detail_resp.text}"
        detail_data = detail_resp.json()
        assert detail_data.get("id") == app_id, "Returned app detail id does not match requested app id"
        assert "name" in detail_data, "App detail missing 'name'"
    except Exception as e:
        assert False, f"Exception fetching app detail or validating data: {e}"

test_open_application_from_apps_list()