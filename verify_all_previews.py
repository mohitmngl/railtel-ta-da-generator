from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 1000})

    # Navigate to app
    page.goto("http://localhost:3000")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)

    # Click on Reports nav link
    page.click("button:has-text('Reports')")
    page.wait_for_timeout(2000)

    # Test all 4 Preview buttons
    report_types = ['TA/Contingent Bill', 'DA Journal', 'Attendance Report', 'Covering Letter']

    for i, report_name in enumerate(report_types):
        print(f"\n--- Testing {report_name} ---")

        # Close any open modal first
        if page.locator(".preview-overlay").is_visible():
            page.click("button.preview-close-btn")
            page.wait_for_timeout(500)

        # Click Preview button
        preview_btn = page.locator("button:has-text('Preview')").nth(i)
        preview_btn.click()
        page.wait_for_timeout(2000)

        # Check modal
        modal = page.locator(".preview-overlay")
        if modal.is_visible():
            print(f"[OK] {report_name} modal opened")

            # Check for tabs (DA Journal has tabs)
            tabs = page.locator(".preview-tab-btn")
            if tabs.count() > 0:
                print(f"  -> Found {tabs.count()} tabs")
                page.screenshot(path=f"preview_{report_name.replace(' ', '_').replace('/', '_')}_tabs.png", full_page=True)
            else:
                print(f"  -> No tabs (single sheet/DOCX)")
                page.screenshot(path=f"preview_{report_name.replace(' ', '_').replace('/', '_')}.png", full_page=True)

            # Check content
            content = page.locator(".preview-content, .preview-tab-content")
            if content.count() > 0 and content.first.is_visible():
                html = page.evaluate("document.querySelector('.preview-content, .preview-tab-content').innerHTML")
                print(f"  -> Content loaded: {len(html)} chars")
            else:
                print(f"  [ERROR] No content visible")

            # Close modal using close button
            page.click("button.preview-close-btn")
            page.wait_for_timeout(500)
        else:
            print(f"[ERROR] {report_name} modal did NOT open")

    browser.close()
