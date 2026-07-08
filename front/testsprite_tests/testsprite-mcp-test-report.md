# TestSprite AI Testing Report(MCP)

---

## 1️⃣ Document Metadata
- **Project Name:** front
- **Date:** 2026-07-06
- **Prepared by:** TestSprite AI Team

---

## 2️⃣ Requirement Validation Summary

### Requirement: User Login & Session
- **Description:** Tests related to user login & session.

#### Test TC001 Sign in and reach the dashboard
- **Test Code:** [TC001_Sign_in_and_reach_the_dashboard.py](./TC001_Sign_in_and_reach_the_dashboard.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 52, in <module>
  File "<string>", line 23, in test_sign_in_and_reach_dashboard
AssertionError: Login failed with status: 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/e408c6d7-28a0-4af1-8eb0-364799cd182d
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC002 Log out and require login again
- **Test Code:** [TC002_Log_out_and_require_login_again.py](./TC002_Log_out_and_require_login_again.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 47, in <module>
  File "<string>", line 21, in test_log_out_and_require_login_again
AssertionError: token missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/0f11f7e9-a5cb-49ba-8dc8-38751680365a
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC004 Stay signed in across protected pages
- **Test Code:** [TC004_Stay_signed_in_across_protected_pages.py](./TC004_Stay_signed_in_across_protected_pages.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 72, in <module>
  File "<string>", line 20, in test_stay_signed_in_across_protected_pages
AssertionError: Login failed

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/75f1a7c3-3976-42e1-bb78-d43985034198
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC006 Restore the dashboard after a missing session
- **Test Code:** [TC006_Restore_the_dashboard_after_a_missing_session.py](./TC006_Restore_the_dashboard_after_a_missing_session.py)
- **Test Error:** Traceback (most recent call last):
  File "<string>", line 19, in test_restore_dashboard_after_missing_session
AssertionError: Login failed: {"error":"username: must not be blank"}

During handling of the above exception, another exception occurred:

Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 53, in <module>
  File "<string>", line 24, in test_restore_dashboard_after_missing_session
AssertionError: Login request failed: Login failed: {"error":"username: must not be blank"}

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/f051a530-502e-4190-b546-86c42d531341
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC007 Recover from an expired session
- **Test Code:** [TC007_Recover_from_an_expired_session.py](./TC007_Recover_from_an_expired_session.py)
- **Test Error:** Traceback (most recent call last):
  File "<string>", line 21, in test_recover_from_expired_session
AssertionError: Login failed: 400 {"error":"username: must not be blank"}

During handling of the above exception, another exception occurred:

Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 85, in <module>
  File "<string>", line 26, in test_recover_from_expired_session
AssertionError: Login request failed: Login failed: 400 {"error":"username: must not be blank"}

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/87cbc6f9-e4c9-4a21-afd1-56836603cda7
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC019 Change password and sign in with the new password
- **Test Code:** [TC019_Change_password_and_sign_in_with_the_new_password.py](./TC019_Change_password_and_sign_in_with_the_new_password.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 92, in <module>
  File "<string>", line 15, in test_change_password_and_sign_in_with_new_password
AssertionError: Login failed with status 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/8013f2c6-878c-41d9-91f1-fc9473d93302
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


### Requirement: Application Management
- **Description:** Tests related to application management.

#### Test TC003 Create and save a new application
- **Test Code:** [TC003_Create_and_save_a_new_application.py](./TC003_Create_and_save_a_new_application.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 83, in <module>
  File "<string>", line 24, in test_create_and_save_new_application
AssertionError: Auth token not found in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/7faf9c1e-21f0-46be-a531-b91711edef2b
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC008 Add a logo to an application
- **Test Code:** [TC008_Add_a_logo_to_an_application.py](./TC008_Add_a_logo_to_an_application.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 124, in <module>
  File "<string>", line 105, in test_add_logo_to_application
  File "<string>", line 18, in get_auth_token
  File "/var/lang/lib/python3.12/site-packages/requests/models.py", line 1024, in raise_for_status
    raise HTTPError(http_error_msg, response=self)
requests.exceptions.HTTPError: 400 Client Error: Bad Request for url: http://localhost:3000/api/auth/login

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/780c99bd-6a75-43bd-976f-59d548c6c6ef
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC009 Open the applications list after sign in
- **Test Code:** [TC009_Open_the_applications_list_after_sign_in.py](./TC009_Open_the_applications_list_after_sign_in.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 41, in <module>
  File "<string>", line 23, in test_open_applications_list_after_sign_in
AssertionError: Auth token not found in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/e76199ba-3763-4fef-8ac7-ac38e19708d5
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC011 Open an application detail page
- **Test Code:** [TC011_Open_an_application_detail_page.py](./TC011_Open_an_application_detail_page.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 56, in <module>
  File "<string>", line 19, in test_open_application_detail_page
AssertionError: Login failed with status 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/ffa28089-97ff-4d37-b49c-e3b737920947
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC015 Update application dependencies and technologies
- **Test Code:** [TC015_Update_application_dependencies_and_technologies.py](./TC015_Update_application_dependencies_and_technologies.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 82, in <module>
  File "<string>", line 18, in test_update_application_dependencies_and_technologies
AssertionError: Auth token missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/d154d6c3-d970-40c5-8620-760f6bdc2ab9
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC017 Open an application from the apps list
- **Test Code:** [TC017_Open_an_application_from_the_apps_list.py](./TC017_Open_an_application_from_the_apps_list.py)
- **Test Error:** Traceback (most recent call last):
  File "<string>", line 22, in test_open_application_from_apps_list
AssertionError: authToken missing in login response

During handling of the above exception, another exception occurred:

Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 55, in <module>
  File "<string>", line 25, in test_open_application_from_apps_list
AssertionError: Exception during login: authToken missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/a3d4ac54-45d1-47cb-abac-1021bff0bcda
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC021 Switch between application list views
- **Test Code:** [TC021_Switch_between_application_list_views.py](./TC021_Switch_between_application_list_views.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 44, in <module>
  File "<string>", line 17, in test_switch_between_application_list_views
AssertionError: Auth token missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/e0dcfc11-49fe-412f-86bd-df417faa03bd
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC023 Prevent unauthorized application deletion
- **Test Code:** [TC023_Prevent_unauthorized_application_deletion.py](./TC023_Prevent_unauthorized_application_deletion.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 92, in <module>
  File "<string>", line 61, in test_prevent_unauthorized_application_deletion
  File "<string>", line 21, in get_auth_token
  File "/var/lang/lib/python3.12/site-packages/requests/models.py", line 1024, in raise_for_status
    raise HTTPError(http_error_msg, response=self)
requests.exceptions.HTTPError: 400 Client Error: Bad Request for url: http://localhost:3000/api/auth/login

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/4dd4d2b9-a7e1-4b40-aa6d-e260d4ad4676
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


### Requirement: Organization Management
- **Description:** Tests related to organization management.

#### Test TC005 Create a new organization
- **Test Code:** [TC005_Create_a_new_organization.py](./TC005_Create_a_new_organization.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 57, in <module>
  File "<string>", line 18, in test_create_new_organization
AssertionError: Login failed: {"error":"username: must not be blank"}

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/7df07c3d-de02-4300-8029-111fb592431b
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC012 Edit an existing organization
- **Test Code:** [TC012_Edit_an_existing_organization.py](./TC012_Edit_an_existing_organization.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 96, in <module>
  File "<string>", line 22, in test_edit_existing_organization
AssertionError: Login failed: {"error":"username: must not be blank"}

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/7adacb24-98bc-4027-a50d-f29fcd7e02c5
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC016 Deactivate an organization
- **Test Code:** [TC016_Deactivate_an_organization.py](./TC016_Deactivate_an_organization.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 64, in <module>
  File "<string>", line 20, in test_deactivate_organization
AssertionError: Login failed with status 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/e30014a0-0708-4130-bd5d-0ea76ec9dbbf
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC022 View organizations as a reference list
- **Test Code:** [TC022_View_organizations_as_a_reference_list.py](./TC022_View_organizations_as_a_reference_list.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 44, in <module>
  File "<string>", line 17, in test_view_organizations_reference_list
AssertionError: Login failed with status 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/37106243-13ea-43ca-8068-dac3b46360d6
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC024 Prevent organization creation by an organization admin
- **Test Code:** [TC024_Prevent_organization_creation_by_an_organization_admin.py](./TC024_Prevent_organization_creation_by_an_organization_admin.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 54, in <module>
  File "<string>", line 25, in test_prevent_organization_creation_by_org_admin
AssertionError: authToken missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/43231f65-b4ac-4682-8f50-343ced9d4fcc
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


## 3️⃣ Coverage & Matching Metrics

- **0.00** of tests passed

| Requirement        | Total Tests | ✅ Passed | ❌ Failed  |
|--------------------|-------------|-----------|------------|
| ...                | ...         | ...       | ...        |
---


## 4️⃣ Key Gaps / Risks
{AI_GNERATED_KET_GAPS_AND_RISKS}
---
### Requirement: User Management & Roles
- **Description:** Tests related to user management & roles.

#### Test TC010 Manage a user within scope
- **Test Code:** [TC010_Manage_a_user_within_scope.py](./TC010_Manage_a_user_within_scope.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 81, in <module>
  File "<string>", line 18, in test_manage_user_within_scope
AssertionError: No auth token received on login

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/9493e685-9eff-480f-a302-a37e78ed4b8c
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC013 Show the role-aware dashboard overview
- **Test Code:** [TC013_Show_the_role_aware_dashboard_overview.py](./TC013_Show_the_role_aware_dashboard_overview.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 68, in <module>
  File "<string>", line 29, in test_show_role_aware_dashboard_overview
AssertionError: Auth token missing in login response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/d8f100f3-e72d-4dda-95d6-e09e2a640226
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC014 View the users list as an authorized admin
- **Test Code:** [TC014_View_the_users_list_as_an_authorized_admin.py](./TC014_View_the_users_list_as_an_authorized_admin.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 44, in <module>
  File "<string>", line 19, in test_view_users_list_as_authorized_admin
AssertionError: Login failed with status code 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/13e7e6ab-f359-42fa-ac3d-c07300f9e5d1
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC018 Prevent duplicate user email creation
- **Test Code:** [TC018_Prevent_duplicate_user_email_creation.py](./TC018_Prevent_duplicate_user_email_creation.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 78, in <module>
  File "<string>", line 19, in test_prevent_duplicate_user_email_creation
  File "<string>", line 11, in get_auth_token
AssertionError: Login failed: {"error":"username: must not be blank"}

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/a01cfc34-3714-4676-ab36-ec4be995c5c2
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


#### Test TC020 Block unauthorized user creation across roles
- **Test Code:** [TC020_Block_unauthorized_user_creation_across_roles.py](./TC020_Block_unauthorized_user_creation_across_roles.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 59, in <module>
  File "<string>", line 19, in test_block_unauthorized_user_creation_across_roles
AssertionError: Login failed with status 400

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/2983aa53-cd07-4cce-a385-d1a3a8cdf575/ad9b60ca-30eb-4ac1-9ec4-9d828d923e1e
- **Status:** ❌ Failed
- **Analysis / Findings:** Test failed with HTTP 400 Bad Request. The backend validation returned `{"error":"username: must not be blank"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON)..
---


## 3️⃣ Coverage & Matching Metrics

- **0%** of tests passed

| Requirement | Total Tests | ✅ Passed | ❌ Failed |
|-------------|-------------|-----------|-----------|
| User Login & Session | 6 | 0 | 6 |
| Application Management | 8 | 0 | 8 |
| Organization Management | 5 | 0 | 5 |
| User Management & Roles | 5 | 0 | 5 |
| **Total** | **24** | **0** | **24** |

---

## 4️⃣ Key Gaps / Risks
> 0% of tests passed.
> **Key Risk**: The proxy configuration was fixed, and the API calls now reach the backend successfully. However, all tests are failing at the login step with an HTTP 400 error `{"error":"username: must not be blank"}`. This means the TestSprite scripts are likely sending the login payload in a format that the Spring Boot backend doesn't accept. The backend API expects a specific payload structure for authentication which the test scripts need to be updated to match.

---
