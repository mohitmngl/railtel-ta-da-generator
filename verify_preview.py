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

    # Take screenshot
    page.screenshot(path="reports_page.png", full_page=True)

    # Check for Preview buttons
    preview_buttons = page.locator("button:has-text('Preview')")
    count = preview_buttons.count()
    print(f"Found {count} Preview buttons")

    if count >= 4:
        # Click the first Preview button (TA)
        preview_buttons.nth(0).click()
        page.wait_for_timeout(2000)

        # Check if modal opened
        modal = page.locator(".preview-overlay")
        if modal.is_visible():
            print("Preview modal opened successfully")
            page.screenshot(path="preview_modal_ta.png", full_page=True)

            # Check modal content
            modal_content = page.locator(".preview-content")
            if modal_content.is_visible():
                print("Modal content is visible")
                html_content = page.evaluate("document.querySelector('.preview-content').innerHTML")
                print(f"Content length: {len(html_content)} chars")
            else:
                print("Modal content is not visible")

            # Close modal
            page.keyboard.press("Escape")
            page.wait_for_timeout(500)
        else:
            print("ERROR: Preview modal did not open")
    else:
        print(f"ERROR: Expected 4 Preview buttons, found {count}")
        # List all buttons for debugging
        buttons = page.locator("button").all()
        print(f"Total buttons: {len(buttons)}")
        for i, btn in enumerate(buttons):
            try:
                text = btn.inner_text()
                if text.strip():
                    print(f"  Button {i}: {text[:80]}")
            except:
                pass

    browser.close()
