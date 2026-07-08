import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
DASHBOARD_ENDPOINT = "/dashboard.html"
TIMEOUT = 30

def test_sign_in_and_reach_dashboard():
    credentials = {
        "email": "admin@rae.gov.mr",
        "password": "admin@rae.gov.mr"
    }
    headers = {"Content-Type": "application/json"}

    try:
        # Step 1: Sign in with valid credentials
        login_response = requests.post(
            url=BASE_URL + LOGIN_ENDPOINT,
            json=credentials,
            headers=headers,
            timeout=TIMEOUT
        )
        assert login_response.status_code == 200, f"Login failed with status: {login_response.status_code}"
        login_json = login_response.json()
        assert "authToken" in login_json, "authToken missing in login response"
        assert "authUser" in login_json, "authUser missing in login response"
        auth_token = login_json["authToken"]

        # Step 2: Access dashboard.html with X-Auth-Token header
        dash_headers = {
            "X-Auth-Token": auth_token
        }
        dashboard_response = requests.get(
            url=BASE_URL + DASHBOARD_ENDPOINT,
            headers=dash_headers,
            timeout=TIMEOUT
        )
        assert dashboard_response.status_code == 200, f"Dashboard access failed with status: {dashboard_response.status_code}"

        dashboard_text = dashboard_response.text

        # Assert main overview elements are visible by checking expected content fragments
        # Based on PRD, expect presence of role-based sidebar, stats widgets, charts
        # We verify presence of keywords or elements usually present in dashboard overview HTML
        assert "<div" in dashboard_text, "Dashboard page content missing or empty"
        assert ("sidebar" in dashboard_text.lower()) or ("nav" in dashboard_text.lower()), "Sidebar/navigation not found on dashboard"
        assert ("chart" in dashboard_text.lower()) or ("stat" in dashboard_text.lower()) or ("summary" in dashboard_text.lower()), "Dashboard summary widgets not found"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_sign_in_and_reach_dashboard()