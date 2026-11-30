# TransitPulse

Demand forecasting and AI-powered operations briefings for the **Fuji Kyuko corridor**: Tokyo highway buses and
the Fujikyuko Line into the Mt. Fuji / Yamanashi / Shizuoka tourism area.

⚠ Simulated operational dataset modeled on public Fuji Kyuko corridor structure — prototype demonstration.

**Future planning scenario:** simulated August 2025 demand combined with planned and newer facilities. Some were not open in August 2025.

## What it does

- **Forecast**: hourly ridership for 4 corridor hubs, 7 days ahead. LightGBM scores 8.2% MAPE against 14.8% for a naive "same hour last week" baseline (8.4% vs 25.2% on holiday days).
  - Shinjuku Expressway Bus Terminal (12,000/day)
  - Kawaguchiko Station (15,000/day)
  - Otsuki Station (9,000/day)
  - Gotemba / Lake Yamanaka (8,500/day)
- **Who is coming**: the expected visitor mix per day: Japan (domestic, about 57–67%), Taiwan, South Korea, China, United States, Europe and Other. It also raises alerts when a travel peak (Golden Week, Obon, New Year (Shōgatsu), Lunar New Year) drives a surge.
- **Morning briefing**: Gemini writes it. Any draft containing a number that isn't in the source data is rejected. Each hub gets its own action, and no action list is repeated. On a rainy, low-visibility day the briefing includes a "Weather pivot" section.
- **Group impact**: carries Kawaguchiko arrivals through to the five group businesses:
  - Fujigoko Loop Bus
  - Fuji-Q Highland (San-X Paradise & Q-STAGE)
  - Mt. Fuji Panoramic Ropeway
  - Hotels & SADEN Sauna
  - Station & Shimoyoshida Retail / F&B

  Conversion rates depend on who is visiting (Tokyo day-trippers vs overnight inbound travellers) and on the weather: rain cuts the ropeway and Fuji-Q, and lifts hotels, the sauna and shops. The rates and capacities are hand-set assumptions in `backend/cascade.py`.
- **AI chat** with read-only, guarded SQL, plus a **data explorer** for checking any number.

The demo clock is **Monday 11 August 2025** (Obon week, inside the Mt. Fuji climbing season). **Thursday 14 August** is the scenario's rainy, low-visibility day.

## Run locally

```
cd backend   && .venv\Scripts\python -m uvicorn main:app --port 8000
cd frontend  && npm run dev        # http://localhost:3001
cd backend   && .venv\Scripts\python -m pytest
```

API endpoints: `/api/forecast`, `/api/actuals`, `/api/briefing`, `/api/chat`, `/api/group-impact` (alias `/api/cascade`), `/api/data/*`.

## Rebuild the data and model

```
cd backend
.venv\Scripts\python generate_data.py   # CSVs in data/ (real Open-Meteo weather for Kawaguchiko)
.venv\Scripts\python load_db.py         # ops.db
.venv\Scripts\python forecast.py        # model.txt + forecasts.csv for the demo week
.venv\Scripts\python evaluate.py        # model vs baseline MAPE
```

Set `TRANSITPULSE_TODAY` to move the demo clock. If you do, re-run all four steps: the rainy-day scenario follows `TODAY`.

The dashboard, AI chat and data explorer are available in English and Japanese (switch at the top right).
A reviewed Gemini briefing is saved in `backend/agent/approved_briefing.json` and is used only while the forecast
facts are unchanged. To replace it, run `python -m agent.briefing --save` from `backend/` and read the result.
