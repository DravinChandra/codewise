# CloudWise — Intelligent Cloud Cost & Architecture Advisor

A full-stack cloud-computing coursework application. It models the fictional ABES Cloud rate card; it does not provision real cloud infrastructure or charge money.

## Stack
- React + Vite + Recharts (frontend)
- Node.js + Express (REST API)
- MongoDB Atlas (saved scenarios; optional locally)
- Vercel (frontend) and Render (backend) deployment targets

## Run locally
1. Install Node.js 20+.
2. In the project root run `npm install`.
3. Copy `server/.env.example` to `server/.env`.
4. Set `MONGODB_URI` if you want persistent saved scenarios. Without it, scenarios work in temporary in-memory mode.
5. Run `npm run dev`.
6. Open http://localhost:5173. API health: http://localhost:5000/health.

## Core routes
- `GET /health`
- `POST /api/estimate`
- `POST /api/scenarios`
- `GET /api/scenarios`
- `GET /api/scenarios/:id`
- `GET /api/scenario/:id` (shareable scenario route)
- `GET /api/scenarios/compare?ids=id1,id2`

## Important model rules
- Target utilisation: 70% per instance
- Minimum instances: 1 for every hour
- Scale-up delay: 1 hour; a newly requested instance serves traffic from the next hour
- 30-day month: 720 hours
- Rate card is fictional and stored in `server/src/config/rateCard.js`

Required formula:
`instances = max(1, ceil(requestsPerSecond / (instanceCapacity * 0.70)))`

## Deployment
- Frontend: Vercel (Root Directory: `client`; build: `npm run build`; output: `dist`)
- Backend: Render (Root Directory: `server`; build: `npm install`; start: `npm start`)
- Add `MONGODB_URI` and `CLIENT_ORIGIN` in Render environment variables.
- Set frontend `VITE_API_URL` to the deployed backend URL (without trailing slash).
- Keep all services on approved free tiers. Never enter a payment card or upgrade.

## Before submission
- Replace sample/demo content with your own verified work.
- Add your own GitHub commits throughout the hackathon.
- Test every feature and understand the code before viva.
- Record AI assistance accurately in your declaration.
- Confirm with faculty whether any roll-number personal variant applies; the supplied CloudWise PDF states common system parameters for all students.
