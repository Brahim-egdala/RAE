import requests
import uuid

BASE_URL = "http://localhost:3000"
AUTH_USERNAME = "admin@rae.gov.mr"
AUTH_PASSWORD = "admin@rae.gov.mr"
TIMEOUT = 30

def test_manage_user_within_scope():
    session = requests.Session()
    headers = {"Accept": "application/json", "Content-Type": "application/json"}

    # Step 0: login to get auth token
    login_payload = {"username": AUTH_USERNAME, "password": AUTH_PASSWORD}
    login_resp = session.post(f"{BASE_URL}/api/auth/login", json=login_payload, headers=headers, timeout=TIMEOUT)
    assert login_resp.status_code == 200, f"Failed to login: {login_resp.status_code} {login_resp.text}"
    auth_token = login_resp.json().get("authToken")
    assert auth_token, "No auth token received on login"
    auth_headers = headers.copy()
    auth_headers["X-Auth-Token"] = auth_token

    created_user_id = None

    try:
        # Step 1: Retrieve list of users to find or create one for update
        users_list_resp = session.get(f"{BASE_URL}/api/users", headers=auth_headers, timeout=TIMEOUT)
        assert users_list_resp.status_code == 200, f"Failed to get users list: {users_list_resp.status_code}"
        users = users_list_resp.json()

        # Try to select a user to update, or create a new one if none exists
        if users and isinstance(users, list):
            user_to_update = users[0]
        else:
            # Create a new user to update later
            unique_email = f"testuser_{uuid.uuid4().hex[:8]}@rae.gov.mr"
            new_user_payload = {
                "email": unique_email,
                "firstName": "Test",
                "lastName": "User",
                "role": "ORG_ADMIN",
                "organizationId": None  # Assuming optional or null allowed for test
            }
            create_resp = session.post(f"{BASE_URL}/api/users", json=new_user_payload, headers=auth_headers, timeout=TIMEOUT)
            assert create_resp.status_code == 201, f"Failed to create user: {create_resp.status_code} {create_resp.text}"
            user_to_update = create_resp.json()
            created_user_id = user_to_update.get("id")
            assert created_user_id is not None, "Created user has no id"

        user_id = user_to_update.get("id")
        assert user_id is not None, "User to update has no id"

        # Step 2: Update the user - e.g. modify firstName and lastName
        updated_first_name = "UpdatedFirstName"
        updated_last_name = "UpdatedLastName"
        update_payload = user_to_update.copy()
        update_payload["firstName"] = updated_first_name
        update_payload["lastName"] = updated_last_name

        update_resp = session.put(f"{BASE_URL}/api/users/{user_id}", json=update_payload, headers=auth_headers, timeout=TIMEOUT)
        assert update_resp.status_code == 200, f"Failed to update user: {update_resp.status_code} {update_resp.text}"
        updated_user = update_resp.json()
        assert updated_user.get("firstName") == updated_first_name, "User firstName not updated"
        assert updated_user.get("lastName") == updated_last_name, "User lastName not updated"

        # Step 3: Retrieve the updated user and confirm changes
        get_updated_resp = session.get(f"{BASE_URL}/api/users/{user_id}", headers=auth_headers, timeout=TIMEOUT)
        assert get_updated_resp.status_code == 200, f"Failed to get updated user: {get_updated_resp.status_code} {get_updated_resp.text}"
        retrieved_user = get_updated_resp.json()
        assert retrieved_user.get("firstName") == updated_first_name, "FirstName mismatch after update"
        assert retrieved_user.get("lastName") == updated_last_name, "LastName mismatch after update"

    finally:
        if created_user_id:
            try:
                del_resp = session.delete(f"{BASE_URL}/api/users/{created_user_id}", headers=auth_headers, timeout=TIMEOUT)
                # Accept 200 or 204 as successful deletion
                assert del_resp.status_code in [200, 204], f"Failed to delete user {created_user_id}: {del_resp.status_code}"
            except Exception:
                pass

test_manage_user_within_scope()
