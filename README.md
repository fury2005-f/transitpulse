# TransitPulse Shuttles

Vans and drivers, hour by hour, for an airport shuttle operator in Bangalore.

**[Live demo](https://transitpulse-ops.vercel.app)**

⚠ All data is synthetic — this is a method demonstration. Not affiliated with any airport or operator.

## The question it answers

How many vans and drivers do we need each hour this week, and when will we run short?

## What it does

- **Forecast**: hourly passengers at 4 pickup points (T1 and T2 arrivals, MG Road, Tech Park), 7 days ahead. LightGBM scores 8.1% MAPE against 11.2% for a naive "same hour last week" baseline (8.6% vs 15.0% on holiday days), measured on synthetic data.
- **Fleet plan**: vans needed each hour, hours short of the 125-van fleet, and drivers per 8-hour shift. 20-seat vans at 80% load, longer round trips in rain. All hand-set assumptions in `backend/fleet.py`.
- **Who is coming**: expected nationality mix, so meet-and-greet and luggage space can be planned.
- **Morning briefing**: Gemini writes it; any number not found in the source data gets the draft rejected.
- **AI chat** with read-only, guarded SQL, plus a **data explorer** to check any number.

## Run locally

```
cd backend   && .venv\Scripts\python -m pip install -r requirements-dev.txt
cd backend   && .venv\Scripts\python -m uvicorn main:app --port 8000
cd frontend  && npm run dev        # http://localhost:3001
cd backend   && .venv\Scripts\python -m pytest
```

