import requests

def test_view_users_list_as_authorized_admin():
    base_url = "http://localhost:3000"
    login_url = f"{base_url}/api/auth/login"
    users_page_url = f"{base_url}/users.html"

    credentials = {
        "email": "admin@rae.gov.mr",
        "password": "admin@rae.gov.mr"
    }
    headers = {
        "Content-Type": "application/json"
    }

    # Step 1: Authenticate and get auth token
    try:
        login_resp = requests.post(login_url, json=credentials, headers=headers, timeout=30)
        assert login_resp.status_code == 200, f"Login failed with status code {login_resp.status_code}"
        login_json = login_resp.json()
        assert "token" in login_json or "authToken" in login_json, "Login response missing auth token"

        # Extract token from possible keys (prefer authToken if present)
        token = login_json.get("authToken") or login_json.get("token")
        assert isinstance(token, str) and token, "Invalid auth token received"

        # Step 2: Access the /users.html page with X-Auth-Token header
        users_headers = {
            "X-Auth-Token": token
        }
        users_resp = requests.get(users_page_url, headers=users_headers, timeout=30)

        assert users_resp.status_code == 200, f"Accessing users page failed with status code {users_resp.status_code}"
        content = users_resp.text

        # Validate that the response contains expected users management page indicators
        # Basic check: presence of keywords like "users", "gestion", "utilisateurs" in French UI
        assert "utilisateur" in content.lower() or "user" in content.lower() or "gerer_utilisateurs" in content.lower(), \
            "Users management list content not found in page"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_view_users_list_as_authorized_admin()