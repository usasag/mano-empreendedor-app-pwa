import os
import time
from playwright.sync_api import sync_playwright

def verify(page):
    print("Navigating to Resources page...")
    try:
        page.goto("http://localhost:3000/resources", timeout=60000)
        page.wait_for_selector("text=Biblioteca de Recursos", timeout=30000)
        print("Resources page loaded.")
        page.screenshot(path="verification_resources.png")
    except Exception as e:
        print(f"Error loading resources: {e}")
        # Try to take a screenshot anyway to debug
        page.screenshot(path="error_resources.png")

    print("Navigating to Events page...")
    try:
        page.goto("http://localhost:3000/events", timeout=60000)
        page.wait_for_selector("text=Agenda de Eventos", timeout=30000)
        print("Events page loaded.")
        page.screenshot(path="verification_events.png")
    except Exception as e:
        print(f"Error loading events: {e}")
        page.screenshot(path="error_events.png")

    print("Navigating to Profile page (to check badges)...")
    try:
        page.goto("http://localhost:3000/profile", timeout=60000)
        time.sleep(5) # Wait for redirects or loading
        page.screenshot(path="verification_profile.png")
        print("Profile page screenshot taken.")
    except Exception as e:
        print(f"Error loading profile: {e}")

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    verify(page)
    browser.close()
