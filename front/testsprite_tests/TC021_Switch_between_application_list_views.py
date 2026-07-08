import requests

BASE_URL = "http://localhost:3000"
USERNAME = "admin@rae.gov.mr"
PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30

def test_switch_between_application_list_views():
    session = requests.Session()
    try:
        # Authenticate to get auth token
        login_payload = {"username": USERNAME, "password": PASSWORD}
        login_resp = session.post(f"{BASE_URL}/api/auth/login", json=login_payload, timeout=TIMEOUT)
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_json = login_resp.json()
        auth_token = login_json.get("authToken")
        assert auth_token, "Auth token missing in login response"

        headers = {
            "X-Auth-Token": auth_token,
            "Accept": "application/json"
        }

        # Get apps list in card view
        card_view_resp = session.get(f"{BASE_URL}/api/apps?view=card", headers=headers, timeout=TIMEOUT)
        assert card_view_resp.status_code == 200, f"Failed to get apps list in card view: {card_view_resp.text}"
        apps_card = card_view_resp.json()
        assert isinstance(apps_card, list), "Apps card view response is not a list"

        # Get apps list in table view
        table_view_resp = session.get(f"{BASE_URL}/api/apps?view=table", headers=headers, timeout=TIMEOUT)
        assert table_view_resp.status_code == 200, f"Failed to get apps list in table view: {table_view_resp.text}"
        apps_table = table_view_resp.json()
        assert isinstance(apps_table, list), "Apps table view response is not a list"

        # Validate that both views have the same applications content by comparing IDs and names
        card_ids = sorted((app.get("id"), app.get("name")) for app in apps_card)
        table_ids = sorted((app.get("id"), app.get("name")) for app in apps_table)
        assert card_ids == table_ids, "Application content mismatch between card and table views"

    finally:
        session.close()

test_switch_between_application_list_views()
