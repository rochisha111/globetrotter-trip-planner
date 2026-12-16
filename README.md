# Globetrotter - AI Trip Planner

Basic scaffold for the **Globetrotter Trip Planner** project.

## Tech Stack
- Backend: Node.js, Express
- (Later) Frontend: React with Maps/Charts

## Project Structure (current)
- `backend/package.json` – Node.js dependencies and scripts
- `backend/src/index.js` – Express server entrypoint

## How to Run (Backend)
1. Open terminal and go to the backend folder:
   ```bash
   cd "D:\cur\Project student\globetrotter-trip-planner\backend"
   npm install
   ```
2. Start the dev server:
   ```bash
   npm run dev
   ```

## How to View / Test
- Check health in browser:
  - `http://localhost:4200/health`
- View sample trip itinerary:
  - `http://localhost:4200/api/trips/sample`
  - Returns demo itinerary for a 3‑day Goa trip with activities and budget.

## Current Basic Features
- `/health` – simple status check
- `/api/trips/sample` – sample trip itinerary with days, activities, budget

## Next Features (Later)
- Destination search API
- Dynamic itinerary generator endpoint
- Budget calculation API
- Weather & maps integration layer
