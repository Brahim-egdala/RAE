import requests

BASE_URL = "http://localhost:3000"
LOGIN_EMAIL = "admin@rae.gov.mr"
LOGIN_PASSWORD = "admin@rae.gov.mr"


def get_auth_token():
    login_data = {"email": LOGIN_EMAIL, "password": LOGIN_PASSWORD}
    resp = requests.post(f"{BASE_URL}/api/auth/login", json=login_data, timeout=30)
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    resp_json = resp.json()
    token = resp_json.get("authToken")
    assert token, "No authToken found in login response"
    return token


def test_prevent_duplicate_user_email_creation():
    token = get_auth_token()
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
        "X-Auth-Token": token
    }

    # Step 1: Create a new user with a unique email
    user_data = {
        "email": "duplicate_test_user@rae.gov.mr",
        "firstName": "Dup",
        "lastName": "Test",
        "role": "USER",
        "password": "TestPass123!"
    }

    user_id = None

    try:
        # Create initial user
        create_resp = requests.post(
            f"{BASE_URL}/api/users",
            headers=headers,
            json=user_data,
            timeout=30
        )
        assert create_resp.status_code == 201, f"Initial user creation failed: {create_resp.text}"
        created_user = create_resp.json()
        user_id = created_user.get("id")
        assert user_id is not None, "Created user ID missing in response"

        # Step 2: Attempt to create another user with the same email (duplicate)
        duplicate_resp = requests.post(
            f"{BASE_URL}/api/users",
            headers=headers,
            json=user_data,
            timeout=30
        )
        # It should reject duplicate with status code 400 and specific message
        assert duplicate_resp.status_code == 400, f"Duplicate creation did not fail as expected: {duplicate_resp.text}"
        resp_json = duplicate_resp.json()
        error_message = resp_json.get("message", "") or resp_json.get("error", "")
        assert "Email déjà utilisé" in error_message, f"Unexpected error message for duplicate email: {error_message}"

    finally:
        # Cleanup: Delete the initially created user if exists
        if user_id:
            try:
                del_resp = requests.delete(
                    f"{BASE_URL}/api/users/{user_id}",
                    headers=headers,
                    timeout=30
                )
                # Either 200 or 204 expected
                assert del_resp.status_code in (200, 204), f"Cleanup user deletion failed: {del_resp.text}"
            except Exception:
                pass


test_prevent_duplicate_user_email_creation()
