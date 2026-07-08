import requests

BASE_URL = "http://localhost:3000"
LOGIN_ENDPOINT = "/api/auth/login"
DASHBOARD_PATH = "/dashboard.html"
TIMEOUT = 30

AUTH_CREDENTIALS = {
    "username": "admin@rae.gov.mr",
    "password": "admin@rae.gov.mr"
}


def test_show_role_aware_dashboard_overview():
    session = requests.Session()
    try:
        # Step 1: Sign in to get auth token and user info
        login_payload = {
            "username": AUTH_CREDENTIALS["username"],
            "password": AUTH_CREDENTIALS["password"]
        }
        login_resp = session.post(
            BASE_URL + LOGIN_ENDPOINT,
            json=login_payload,
            timeout=TIMEOUT
        )
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        login_data = login_resp.json()
        assert "authToken" in login_data, "Auth token missing in login response"
        token = login_data["authToken"]
        assert "authUser" in login_data and "role" in login_data["authUser"], "User role info missing"

        headers = {
            "X-Auth-Token": token
        }

        # Step 2: Access the dashboard page with authentication
        dashboard_resp = session.get(
            BASE_URL + DASHBOARD_PATH,
            headers=headers,
            timeout=TIMEOUT
        )
        assert dashboard_resp.status_code == 200, f"Failed to load dashboard: {dashboard_resp.status_code}"

        content = dashboard_resp.text

        # Validate presence of role-relevant navigation elements (role-aware sidebar)
        user_role = login_data["authUser"]["role"]
        # We expect dashboard to contain the role name visibly in navigation or page content
        assert user_role.lower() in content.lower(), "Dashboard does not reflect user role in navigation"

        # Validate presence of main summary widgets (some summary cards)
        summary_keywords = [
            "summary", "overview", "organizations", "applications", "usage"
        ]
        assert any(keyword.lower() in content.lower() for keyword in summary_keywords), "Summary widgets missing on dashboard"

        # Validate presence of chart widgets (organization bar chart, app donut chart)
        chart_keywords = [
            "chart", "bar chart", "donut chart", "canvas", "svg"
        ]
        assert any(keyword.lower() in content.lower() for keyword in chart_keywords), "Chart widgets missing on dashboard"

    finally:
        session.close()


test_show_role_aware_dashboard_overview()
