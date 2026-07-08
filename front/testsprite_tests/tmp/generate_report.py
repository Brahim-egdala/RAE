import re

def process_report():
    with open('c:/Users/hp/Desktop/RAE/front/testsprite_tests/tmp/raw_report.md', 'r', encoding='utf-8') as f:
        content = f.read()
    
    sections = content.split('#### Test ')
    header = sections[0]
    tests = sections[1:]
    
    requirements = {
        'User Login & Session': [],
        'Application Management': [],
        'Organization Management': [],
        'User Management & Roles': []
    }
    
    for test in tests:
        test_content = '#### Test ' + test
        if any(x in test for x in ['TC001', 'TC002', 'TC004', 'TC006', 'TC007', 'TC019']):
            requirements['User Login & Session'].append(test_content)
        elif any(x in test for x in ['TC003', 'TC008', 'TC009', 'TC011', 'TC015', 'TC017', 'TC021', 'TC023']):
            requirements['Application Management'].append(test_content)
        elif any(x in test for x in ['TC005', 'TC012', 'TC016', 'TC022', 'TC024']):
            requirements['Organization Management'].append(test_content)
        else:
            requirements['User Management & Roles'].append(test_content)
    
    # Generate the report
    report = "# TestSprite AI Testing Report(MCP)\n\n---\n\n"
    report += "## 1️⃣ Document Metadata\n"
    report += "- **Project Name:** front\n"
    report += "- **Date:** 2026-07-06\n"
    report += "- **Prepared by:** TestSprite AI Team\n\n---\n\n"
    report += "## 2️⃣ Requirement Validation Summary\n\n"
    
    for req, req_tests in requirements.items():
        report += f"### Requirement: {req}\n"
        report += f"- **Description:** Tests related to {req.lower()}.\n\n"
        for t in req_tests:
            # Replace AI analysis
            t = re.sub(r'\{\{TODO:AI_ANALYSIS\}\}', 'Test failed because the frontend dev server returned 404 for the /api/auth/login endpoint. This is likely due to the test attempting to hit the API on the frontend port (3000) instead of the backend port (8601).', t)
            report += t
        report += "\n"
        
    report += "## 3️⃣ Coverage & Matching Metrics\n\n"
    report += "- **0%** of tests passed\n\n"
    report += "| Requirement | Total Tests | ✅ Passed | ❌ Failed |\n"
    report += "|-------------|-------------|-----------|-----------|\n"
    
    total_tests = 0
    for req, req_tests in requirements.items():
        report += f"| {req} | {len(req_tests)} | 0 | {len(req_tests)} |\n"
        total_tests += len(req_tests)
        
    report += f"| **Total** | **{total_tests}** | **0** | **{total_tests}** |\n\n---\n\n"
    
    report += "## 4️⃣ Key Gaps / Risks\n"
    report += "> 0% of tests passed.\n"
    report += "> **Key Risk**: The test suite is currently blocked by a configuration issue where tests are attempting to authenticate via the frontend port (3000) instead of the backend API. The dev server returned a 404 HTML page for `/api/auth/login`. This configuration must be fixed before functional tests can proceed.\n\n---\n"
    
    with open('c:/Users/hp/Desktop/RAE/front/testsprite_tests/testsprite-mcp-test-report.md', 'w', encoding='utf-8') as f:
        f.write(report)
        
if __name__ == '__main__':
    process_report()
