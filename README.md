# PREBUU 70 - Click Tracker & Link Shortener

A self-contained Bitly-like link shortener and click tracking application for **PREBUU 70** (University Orientation / Enrollment). It allows you to redirect students through short local URLs, increment click counts, and display real-time statistics in a premium dashboard.

## Features

- **Google Sheet Sync:** Automatically fetches faculties and target Google Drive links from your public Google Sheet CSV export.
- **Sleek Admin Dashboard:** Real-time leaderboard rankings, total click metrics, and clean click counts.
- **Easy Link Copying:** Copy tracking links dynamically to your clipboard for easy pasting into Google Sites.
- **Double-Click Launch:** Simply double-click `run_app.bat` to boot up the server and open the dashboard in your browser.
- **Vercel KV Ready:** Supports hybrid local storage (`db.json`) and online database storage (`Vercel KV` / Redis) automatically upon deployment to Vercel.

## Running Locally

1. Make sure [Node.js](https://nodejs.org/) is installed.
2. Double-click the **`run_app.bat`** file in the project folder (or run `npm run dev` in your command line).
3. The dashboard will automatically open in your browser at `http://localhost:3000`.

## Production Build & Deploy

This project is built using Next.js. You can build it for production:

```bash
npm run build
npm run start
```

### Deploying to Vercel (Online Mode)
1. Push this project to GitHub.
2. Import the repository into [Vercel](https://vercel.com).
3. Under the **Storage** tab on the Vercel dashboard, click **Create Database** -> **KV (Redis)** and connect it to your project.
4. Vercel will automatically inject the necessary environment variables (`KV_REST_API_URL`, etc.).
5. The application will detect the KV store and automatically switch to saving clicks online!
