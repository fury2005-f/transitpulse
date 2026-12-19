# ALL DATA IS SYNTHETIC — this is a method demonstration.
"""Fleet planner: turns the hourly passenger forecast into vans and driver shifts.

departures per hour = ceil(passengers / (seats x target load))        per pickup point
vans busy           = departures x round-trip hours  (Little's law)   summed over pickup points

All the constants are hand-set assumptions.
"""

import math
from datetime import date, timedelta

from database import LOCATIONS, TODAY, read_sql
from forecast import HORIZON_DAYS, forecast_hours

SEATS = 20
TARGET_LOAD = 0.8
FLEET_SIZE = 125
ROUND_TRIP_H = {"t1_domestic": 2.5, "t2_international": 2.5, "cbd_pickup": 2.4, "techpark_pickup": 3.0}
RAIN_MM = 0.5           # hourly rain above this slows the road
RAIN_SLOWDOWN = 1.25    # round trips take this much longer
SHIFTS = (("00:00-08:00", 0), ("08:00-16:00", 8), ("16:00-24:00", 16))


def departures(passengers: float) -> int:
    return math.ceil(passengers / (SEATS * TARGET_LOAD))


# ponytail: assumes each departure ties up its own van. Pairing a city-to-airport run with an
# arrivals run would need fewer, so this is an upper bound; model the pairing if it matters.
def vans_needed(passengers: dict[str, float], rain_mm: float) -> int:
    """Vans busy in one hour, given passengers waiting at each pickup point."""
    slow = RAIN_SLOWDOWN if rain_mm > RAIN_MM else 1.0
    return math.ceil(sum(departures(p) * ROUND_TRIP_H[loc] * slow for loc, p in passengers.items()))


def fleet_for_day(day: date) -> dict:
    by_loc = {loc: forecast_hours(loc, day)["forecast"].tolist() for loc in LOCATIONS}
    # same "perfect weather forecast" assumption as the model (see forecast.py)
    rain = read_sql("SELECT timestamp, rain_mm FROM weather WHERE substr(timestamp, 1, 10) = ? ORDER BY timestamp",
                    (day.isoformat(),))["rain_mm"].tolist()
    hours = []
    for h in range(24):
        waiting = {loc: by_loc[loc][h] for loc in LOCATIONS}
        hours.append({
            "hour": f"{h:02d}:00",
            "passengers": int(round(sum(waiting.values()))),
            "departures": sum(departures(p) for p in waiting.values()),
            "vans": vans_needed(waiting, rain[h]),
            "rain": rain[h] > RAIN_MM,
        })
    peak = max(hours, key=lambda x: x["vans"])
    shifts = [{"shift": name, "drivers": max(x["vans"] for x in hours[start:start + 8])} for name, start in SHIFTS]
    return {
        "date": day.isoformat(),
        "weekday": day.strftime("%A"),
        "passengers": int(round(sum(sum(v) for v in by_loc.values()))),
        "fleet_size": FLEET_SIZE,
        "peak_vans": peak["vans"],
        "peak_hour": peak["hour"],
        "short_hours": [x["hour"] for x in hours if x["vans"] > FLEET_SIZE],
        "rain_hours": sum(x["rain"] for x in hours),
        "driver_shifts": shifts,
        "hours": hours,
    }


def fleet_week() -> list[dict]:
    return [fleet_for_day(TODAY + timedelta(days=i)) for i in range(HORIZON_DAYS)]
