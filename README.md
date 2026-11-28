# Roam Travel Planner

Roam is a lightweight travel-planning app for organizing destinations, trip dates, budgets, and travel expenses. It runs locally on Node.js and stores your plans in a JSON file in the project folder.

## Features

- Create trips with a destination, start and end dates, trip style, and estimated budget.
- See whether each trip is planned, in progress, or in the past.
- Track expenses for each trip by description, category, amount, and date.
- Review trip budgets, spending totals, remaining budget, and expense totals by category.
- See a list of upcoming trips and their dates.
- Edit your plans by adding or removing expenses, or delete a trip and its expenses.
- Keep trip data between runs in `data/trips.json`.

All amounts are displayed in US dollars (USD).

## Requirements

- Node.js 18 or newer
- npm (included with Node.js)

The app uses only Node.js built-in modules; no third-party packages are required.

## Run locally

1. Open a terminal in this project folder—the one containing `package.json`.
2. Start the server:

   ```sh
   npm start
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.
4. To stop the server, press `Ctrl+C` in the terminal.

The server uses port `3000` by default. To use another port, set the `PORT` environment variable before starting it.

## Project structure

```text
.
├── data/
│   └── trips.json       # Locally saved trips and expenses
├── public/
│   ├── app.js           # Browser-side interface and API calls
│   ├── index.html       # App page
│   └── styles.css       # Responsive styles
├── package.json         # Project metadata and start script
├── package-lock.json    # npm lockfile
├── README.md
└── server.js            # Node.js web server and JSON API
```

## Data and privacy

Trips and expenses are saved locally in `data/trips.json` by the server. They are not uploaded to a cloud service. Back up this file if you want to preserve your plans when moving or removing the project.

## API overview

The local server provides these JSON endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/trips` | List trips |
| `POST` | `/api/trips` | Create a trip |
| `DELETE` | `/api/trips/:tripId` | Delete a trip and its expenses |
| `POST` | `/api/trips/:tripId/expenses` | Add an expense |
| `DELETE` | `/api/trips/:tripId/expenses/:expenseId` | Remove an expense |

## Troubleshooting

- **Port 3000 is already in use:** Stop the other app using that port or set `PORT` to a different available port.
- **The page cannot load trip data:** Confirm the server is running in the terminal and reload the page.
- **A trip or expense is missing after moving the project:** Check that `data/trips.json` was copied with the project.

* TEAM MEMBERS 
@  MALLU SANDEEP KUMAR
@	MANGAMPALLI RAJASHEKAR
@	MANNEM THIRUPATHI SWAMY
@	MANNERU RAVI TEJA
@	MARELLA PUSHPA
