const fs = require('fs');

function processReport() {
    const content = fs.readFileSync('c:/Users/hp/Desktop/RAE/front/testsprite_tests/tmp/raw_report.md', 'utf-8');
    
    const sections = content.split('#### Test ');
    const tests = sections.slice(1);
    
    const requirements = {
        'User Login & Session': [],
        'Application Management': [],
        'Organization Management': [],
        'User Management & Roles': []
    };
    
    tests.forEach(test => {
        const testContent = '#### Test ' + test;
        if (['TC001', 'TC002', 'TC004', 'TC006', 'TC007', 'TC019'].some(x => test.includes(x))) {
            requirements['User Login & Session'].push(testContent);
        } else if (['TC003', 'TC008', 'TC009', 'TC011', 'TC015', 'TC017', 'TC021', 'TC023'].some(x => test.includes(x))) {
            requirements['Application Management'].push(testContent);
        } else if (['TC005', 'TC012', 'TC016', 'TC022', 'TC024'].some(x => test.includes(x))) {
            requirements['Organization Management'].push(testContent);
        } else {
            requirements['User Management & Roles'].push(testContent);
        }
    });
    
    let report = "# TestSprite AI Testing Report(MCP)\n\n---\n\n";
    report += "## 1️⃣ Document Metadata\n";
    report += "- **Project Name:** front\n";
    report += "- **Date:** 2026-07-06\n";
    report += "- **Prepared by:** TestSprite AI Team\n\n---\n\n";
    report += "## 2️⃣ Requirement Validation Summary\n\n";
    
    for (const [req, reqTests] of Object.entries(requirements)) {
        report += `### Requirement: ${req}\n`;
        report += `- **Description:** Tests related to ${req.toLowerCase()}.\n\n`;
        reqTests.forEach(t => {
            let analysis = "Test failed with HTTP 400 Bad Request. The backend validation returned `{\"error\":\"username: must not be blank\"}` or similar errors. This indicates that the automated test script is not providing the credentials in the exact format the backend expects (e.g., missing fields, wrong JSON payload structure, or form-data vs JSON).";
            t = t.replace(/\{\{TODO:AI_ANALYSIS\}\}/g, analysis);
            report += t + "\n";
        });
    }
    
    report += "## 3️⃣ Coverage & Matching Metrics\n\n";
    report += "- **0%** of tests passed\n\n";
    report += "| Requirement | Total Tests | ✅ Passed | ❌ Failed |\n";
    report += "|-------------|-------------|-----------|-----------|\n";
    
    let totalTests = 0;
    for (const [req, reqTests] of Object.entries(requirements)) {
        report += `| ${req} | ${reqTests.length} | 0 | ${reqTests.length} |\n`;
        totalTests += reqTests.length;
    }
        
    report += `| **Total** | **${totalTests}** | **0** | **${totalTests}** |\n\n---\n\n`;
    
    report += "## 4️⃣ Key Gaps / Risks\n";
    report += "> 0% of tests passed.\n";
    report += "> **Key Risk**: The proxy configuration was fixed, and the API calls now reach the backend successfully. However, all tests are failing at the login step with an HTTP 400 error `{\"error\":\"username: must not be blank\"}`. This means the TestSprite scripts are likely sending the login payload in a format that the Spring Boot backend doesn't accept. The backend API expects a specific payload structure for authentication which the test scripts need to be updated to match.\n\n---\n";
    
    fs.writeFileSync('c:/Users/hp/Desktop/RAE/front/testsprite_tests/testsprite-mcp-test-report.md', report, 'utf-8');
}

processReport();
