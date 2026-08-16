from playwright.sync_api import sync_playwright, expect

URL = "http://127.0.0.1:4173"


def fill_example(page):
    page.fill("#sale-price", "1000000")
    page.fill("#mortgage-balance", "500000")
    page.fill("#mortgage-penalty", "5000")
    page.fill("#first-rate", "7")
    page.fill("#balance-rate", "2.5")
    page.fill("#gst-rate", "5")
    page.fill("#legal-fees", "2000")
    page.fill("#property-tax", "1000")
    page.fill("#other-expenses", "500")


def assert_example(page):
    expect(page.locator("#result-net")).to_have_text("$460,525.00")
    expect(page.locator("#result-sale-price")).to_have_text("$1,000,000.00")
    expect(page.locator("#result-mortgage")).to_have_text("$500,000.00")
    expect(page.locator("#result-commission")).to_have_text("$29,500.00")
    expect(page.locator("#result-gst")).to_have_text("$1,475.00")
    expect(page.locator("#result-legal")).to_have_text("$2,000.00")
    expect(page.locator("#result-penalty")).to_have_text("$5,000.00")
    expect(page.locator("#result-tax")).to_have_text("$1,000.00")
    expect(page.locator("#result-other")).to_have_text("$500.00")
    expect(page.locator("#result-equity")).to_have_text("$500,000.00")
    expect(page.locator("#result-selling-costs")).to_have_text("$39,475.00")


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.goto(URL, wait_until="networkidle")
    page.wait_for_selector("#calculator-form")

    assert page.title() == "Property Net Proceeds Calculator"
    fill_example(page)
    page.get_by_role("button", name="Calculate").click()
    page.wait_for_selector("#results:not([hidden])")
    assert_example(page)
    page.screenshot(path="output/playwright/desktop-example.png", full_page=True)
    print("PASS desktop example $460,525.00")

    page.get_by_role("button", name="Reset").click()
    assert page.locator("#results").is_hidden()
    assert page.locator("#sale-price").input_value() == ""
    assert page.locator("#first-rate").input_value() == "7"
    assert page.locator("#balance-rate").input_value() == "2.5"
    assert page.locator("#gst-rate").input_value() == "5"
    print("PASS reset restores defaults")

    page.get_by_role("button", name="Calculate").click()
    expect(page.locator("#sale-price")).to_have_attribute("aria-invalid", "true")
    print("PASS blank sale price shows validation")

    page.set_viewport_size({"width": 390, "height": 844})
    fill_example(page)
    page.get_by_role("button", name="Calculate").click()
    page.wait_for_selector("#results:not([hidden])")
    assert_example(page)
    expect(page.locator("#mobile-summary")).to_be_visible()
    expect(page.locator("#mobile-net")).to_have_text("$460,525.00")
    page.screenshot(path="output/playwright/mobile-example.png", full_page=True)
    page.locator("#mobile-summary").screenshot(path="output/playwright/mobile-summary.png")
    print("PASS mobile example $460,525.00")

    browser.close()
    print("All browser checks passed")
