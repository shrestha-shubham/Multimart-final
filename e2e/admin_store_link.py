"""End-to-end check: an admin links a seller to a store on /admin and the link survives a reload.

Usage: python3 e2e/admin_store_link.py <seller-email> [store-name]
Needs a signed-in admin session (lovable auth-session --json --user <admin-uuid>) and the dev server on :8080.
The seller must start unlinked; the script unlinks again at the end so it leaves no trace.
"""
import asyncio, sys
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

APP = "http://localhost:8080"
SELLER = sys.argv[1]
STORE = sys.argv[2] if len(sys.argv) > 2 else "Fresh Mart"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await (await signed_in_context(browser)).new_page()
        await page.goto(f"{APP}/admin")
        select = page.get_by_label(f"Store for {SELLER}")
        await expect(select).to_be_visible(timeout=20000)
        await expect(select).to_have_value("")
        await select.select_option(label=STORE)
        row = page.locator("tr", has=select)
        await row.get_by_role("button", name="Save").click()
        await expect(page.get_by_text("Seller linked")).to_be_visible()

        await page.reload()
        select = page.get_by_label(f"Store for {SELLER}")
        await expect(select).to_be_visible(timeout=20000)
        chosen = await select.evaluate("s => s.options[s.selectedIndex].text")
        assert chosen == STORE, f"after reload expected {STORE!r}, got {chosen!r}"
        print(f"PASS: {SELLER} still linked to {STORE} after reload")

        await page.locator("tr", has=select).get_by_role("button", name="Unlink").click()
        await expect(page.get_by_text("Seller unlinked")).to_be_visible()
        await browser.close()

asyncio.run(main())
