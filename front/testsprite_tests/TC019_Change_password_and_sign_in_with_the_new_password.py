import requests

BASE_URL = "http://localhost:3000"
USERNAME = "admin@rae.gov.mr"
CURRENT_PASSWORD = "admin@rae.gov.mr"
NEW_PASSWORD = "NewP@ssw0rd2026!"

def test_change_password_and_sign_in_with_new_password():
    session = requests.Session()
    timeout = 30

    # Step 1: Login to get initial token
    login_data = {"email": USERNAME, "password": CURRENT_PASSWORD}
    login_resp = session.post(f"{BASE_URL}/api/auth/login", json=login_data, timeout=timeout)
    assert login_resp.status_code == 200, f"Login failed with status {login_resp.status_code}"
    login_json = login_resp.json()
    auth_token = login_json.get("authToken")
    assert auth_token, "No authToken found in login response"
    headers = {"X-Auth-Token": auth_token}

    try:
        # Step 2: Change password using the password update API
        password_change_payload = {
            "currentPassword": CURRENT_PASSWORD,
            "newPassword": NEW_PASSWORD
        }
        pwd_change_resp = session.post(
            f"{BASE_URL}/api/auth/password", 
            json=password_change_payload, 
            headers=headers,
            timeout=timeout
        )
        assert pwd_change_resp.status_code == 200, f"Password change failed with status {pwd_change_resp.status_code}"

        # Step 3: Logout after password change
        logout_resp = session.post(
            f"{BASE_URL}/api/auth/logout", 
            headers=headers,
            timeout=timeout
        )
        assert logout_resp.status_code == 200, f"Logout failed with status {logout_resp.status_code}"

        # Step 4: Try to login with the old password - expect failure
        old_login_data = {"email": USERNAME, "password": CURRENT_PASSWORD}
        old_login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=old_login_data, timeout=timeout)
        assert old_login_resp.status_code == 403 or old_login_resp.status_code == 400 or old_login_resp.status_code == 401, (
            "Old password login should fail but succeeded"
        )

        # Step 5: Login with the new password - expect success
        new_login_data = {"email": USERNAME, "password": NEW_PASSWORD}
        new_login_resp = requests.post(f"{BASE_URL}/api/auth/login", json=new_login_data, timeout=timeout)
        assert new_login_resp.status_code == 200, f"Login with new password failed with status {new_login_resp.status_code}"
        new_login_json = new_login_resp.json()
        new_auth_token = new_login_json.get("authToken")
        assert new_auth_token, "No authToken found on login with new password"

        # Step 6: Logout from new session
        new_headers = {"X-Auth-Token": new_auth_token}
        final_logout_resp = requests.post(
            f"{BASE_URL}/api/auth/logout", 
            headers=new_headers,
            timeout=timeout
        )
        assert final_logout_resp.status_code == 200, f"Final logout failed with status {final_logout_resp.status_code}"

    finally:
        # Cleanup: revert password to original to keep state clean
        # Login with new password first to get token to revert
        revert_session = requests.Session()
        revert_login_data = {"email": USERNAME, "password": NEW_PASSWORD}
        revert_login_resp = revert_session.post(f"{BASE_URL}/api/auth/login", json=revert_login_data, timeout=timeout)
        if revert_login_resp.status_code == 200:
            revert_json = revert_login_resp.json()
            revert_token = revert_json.get("authToken")
            if revert_token:
                revert_headers = {"X-Auth-Token": revert_token}
                revert_payload = {
                    "currentPassword": NEW_PASSWORD,
                    "newPassword": CURRENT_PASSWORD
                }
                revert_session.post(
                    f"{BASE_URL}/api/auth/password",
                    json=revert_payload,
                    headers=revert_headers,
                    timeout=timeout
                )
                # Logout after reverting password
                revert_session.post(f"{BASE_URL}/api/auth/logout", headers=revert_headers, timeout=timeout)


test_change_password_and_sign_in_with_new_password()