# WarehouseWatch

**WarehouseWatch** is a full-stack job monitoring system engineered to track Amazon warehouse & fulfillment center job postings in real time and immediately alert you when new shifts appear.

---

## How to Find the Real Amazon Jobs JSON Endpoint in DevTools

To feed live data into WarehouseWatch from Amazon's internal job feed:

1. **Open Amazon's Hiring Site:**
   - Go to [hiring.amazon.com](https://hiring.amazon.com) or [amazon.jobs](https://www.amazon.jobs/en/job_categories/fulfillment-operations) in your browser (Google Chrome, Firefox, or Edge).
2. **Open Developer Tools:**
   - Press `F12` on Windows/Linux or `Cmd + Option + I` on macOS (or right-click anywhere and select **Inspect**).
3. **Filter Network Requests for JSON:**
   - Select the **Network** tab in DevTools.
   - Click the **Fetch/XHR** filter pill to isolate API requests from stylesheets and images.
4. **Search Your Location:**
   - Enter your zip code, city, or warehouse code on Amazon's search bar and click Search.
5. **Locate the Job Search API Request:**
   - Look in the Network table for request names such as:
     - `search?locale=en-US`
     - `search.json?category[]=fulfillment-operations...`
     - `jobs?postalCode=...`
   - Click on the request and check the **Response** tab to verify it contains job listings, pay rates, and schedule objects.
6. **Copy and Paste the URL:**
   - Right-click the request row in DevTools &rarr; **Copy** &rarr; **Copy URL**.
   - Open **WarehouseWatch** &rarr; navigate to **Settings & Telegram**.
   - Toggle **Mock Data Mode** to OFF.
   - Paste the copied URL into the **JSON Data Source Endpoint URL** field.
   - Click **Save Settings**. WarehouseWatch will now periodically poll your custom Amazon endpoint server-side!

---

## Architecture & Features

- **CORS Bypass**: Polling is executed server-side via Node.js/Express, ensuring requests to external Amazon endpoints are never blocked by browser CORS restrictions.
- **Configurable Mapping Layer**: Located in `src/utils/jobMapper.ts`. Easily normalize any JSON payload structure into standard `{ id, title, location, shiftType, pay, payPerHour, url, dateFound }` fields.
- **Background Checking**: Polite polling scheduler (configurable between 5 and 60 minutes) with custom `User-Agent` headers.
- **Multi-Channel Alerts**:
  - In-app notification toast banner
  - Synthesized Web Audio chime alert
  - Native browser desktop / mobile push notifications
  - Telegram Bot integration with instant Markdown-formatted alerts
- **Saved Searches**: Create multiple named filter configurations with custom keyword, location, shift type, and minimum pay.
- **History Archive**: Full audit log of all seen jobs with greyed-out status for filled or expired listings.
- **PWA Ready**: Installable on iOS and Android devices with offline manifest and responsive layout.
