# ALL DATA IS SYNTHETIC â€” this is a method demonstration.
"""Cross-segment demand cascade: transport forecast -> downstream Fuji Kyuko group businesses.

Visitors arriving at Kawaguchiko Station (by highway bus or the Fujikyuko Line) flow on to the loop
bus, Fuji-Q Highland, the ropeway, hotels/sauna and retail. Shinjuku and Otsuki are en-route
gateways for the same travellers, so they are not added again. Each business converts arrivals at a
rate that depends on who is visiting (Tokyo day-trippers vs overnight inbound travellers) and on
the weather: rain and low Mt. Fuji visibility push demand from outdoor rides and the ropeway to rain-friendly businesses.
"""

from datetime import date, timedelta

from database import LOCATIONS, RAINY_MM, TODAY, capacity_limits, daytime_rain
from forecast import HORIZON_DAYS, forecast_hours
from nationality import expected_mix

ARRIVAL_HUB = "kawaguchiko"

INBOUND = ("TW", "KR", "CN", "US", "EU", "OTHER")


def _rates(domestic: float, inbound: float, **overrides: float) -> dict[str, float]:
    return {"JP": domestic, **{nat: inbound for nat in INBOUND}, **overrides}


# rate_by_nat: share of each nationality's arrivals that use the business (blended ~ the % in the name
# comment at a typical ~60% domestic mix). rain_factor: multiplier on a rainy, low-visibility day.
SEGMENTS = {
    "loop_bus": {  # ~85%
        "name": "Fujigoko Loop Bus", "capacity": 9000, "unit": "riders",
        "rate_by_nat": _rates(0.82, 0.90), "rain_factor": 1.0,
    },
    "theme_park": {  # ~45%; outdoor rides stop in rain, so the park falls overall (its all-weather rides take staff and guests)
        "name": "Fuji-Q Highland (San-X Paradise & Q-STAGE)", "capacity": 4500, "unit": "entries",
        "rate_by_nat": _rates(0.50, 0.37, TW=0.42, KR=0.40), "rain_factor": 0.8,
    },
    "ropeway": {  # ~30%; nobody rides up to see a mountain hidden in cloud
        "name": "Mt. Fuji Panoramic Ropeway", "capacity": 2600, "unit": "riders",
        "rate_by_nat": _rates(0.25, 0.38, CN=0.42), "rain_factor": 0.3,
    },
    "hotel": {  # ~13%; inbound travellers stay overnight, day-trippers mostly don't
        "name": "Hotels & SADEN Sauna (Hotel Mt. Fuji Vignette Collection)", "capacity": 1300, "unit": "guests",
        "rate_by_nat": _rates(0.08, 0.20, US=0.22, EU=0.22), "rain_factor": 1.6,
    },
    "retail": {  # ~70%
        "name": "Station & Shimoyoshida Retail / F&B", "capacity": 7000, "unit": "transactions",
        "rate_by_nat": _rates(0.66, 0.77), "rain_factor": 1.35,
    },
}


def cascade_for_day(day: date) -> dict:
    """Downstream cascade for one day, driven by arrivals at Kawaguchiko Station."""
    arrivals = float(forecast_hours(ARRIVAL_HUB, day)["forecast"].sum())
    mix = expected_mix(ARRIVAL_HUB, day)
    rain = daytime_rain(day)
    rainy = rain >= RAINY_MM

    segments = []
    for seg_id, seg in SEGMENTS.items():
        # weighted conversion: sum of (nationality share * that nationality's conversion rate)
        rate = sum(share * seg["rate_by_nat"][nat] for nat, share in mix.items())
        weather = seg["rain_factor"] if rainy else 1.0
        volume = int(round(arrivals * rate * weather))
        segments.append({
            "id": seg_id,
            "name": seg["name"],
            "volume": volume,
            "unit": seg["unit"],
            "capacity": seg["capacity"],
            "capacity_pct": round(volume / seg["capacity"] * 100, 1),
            "weather_factor": weather,
        })

    return {
        "date": day.isoformat(),
        "weekday": day.strftime("%A"),
        "arrival_hub": LOCATIONS[ARRIVAL_HUB],
        "transport_total": int(round(arrivals)),
        "transport_capacity": capacity_limits()[ARRIVAL_HUB],
        "daytime_rain_mm": rain,
        "rainy_low_visibility": rainy,
        "segments": segments,
    }


def cascade_week() -> list[dict]:
    """Cascade for the full forecast horizon."""
    return [cascade_for_day(TODAY + timedelta(days=i)) for i in range(HORIZON_DAYS)]
