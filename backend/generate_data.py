# ALL DATA IS SYNTHETIC — this is a method demonstration.
"""
Generates synthetic hourly ridership for the Fuji Kyuko corridor (Tokyo -> Mt. Fuji / Yamanashi /
Shizuoka), broken down by visitor nationality.

Outputs (backend/data/):
  ridership.csv             timestamp, location, nationality, riders
  weather.csv               timestamp, temperature_c, rain_mm
  holidays.csv              date, country, holiday_name
  nationality_profiles.csv  one row per nationality (shares, multipliers, seasonality, services)
"""

import csv
import json
import math
import os
import random
from datetime import date, datetime, timedelta

import httpx
import numpy as np

from database import RAINY_DAY, TODAY, in_climbing_season

START_DATE = date(2024, 1, 1)
END_DATE = date(2025, 12, 31)
LAT, LON = 35.50, 138.76  # Kawaguchiko, Yamanashi
DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DOMESTIC = "JP"

INBOUND = "Alipay/WeChat Pay & contactless card readiness, Fujiyama Connect highway bus web booking guidance"

# nationality -> visitor profile. seasonal = 12 monthly weights (Jan..Dec), ~1.0 on average.
PROFILES = {
    "JP": dict(name="Japan (Domestic)", base_share=62.0, holiday_multiplier=1.25,
               seasonal=[1.1, 0.9, 1.0, 1.0, 1.15, 0.9, 1.0, 1.1, 1.0, 1.05, 1.1, 0.95],
               services="Extra Fujigoko loop bus departures, IC card (Suica/PASMO) gate flow support, "
                        "Driver shift & fleet load balancing"),
    "TW": dict(name="Taiwan", base_share=9.0, holiday_multiplier=2.2,
               seasonal=[1.2, 1.3, 1.0, 1.0, 0.8, 0.9, 1.1, 1.1, 0.9, 1.0, 0.9, 1.0],
               services=f"Multilingual staff (ZH) at Kawaguchiko & Otsuki, {INBOUND}"),
    "KR": dict(name="South Korea", base_share=8.0, holiday_multiplier=1.8,
               seasonal=[1.2, 1.1, 0.9, 1.0, 0.9, 0.9, 1.1, 1.1, 1.0, 1.0, 0.9, 1.0],
               services=f"Multilingual staff (KO) at Kawaguchiko & Otsuki, {INBOUND}"),
    "CN": dict(name="China", base_share=8.0, holiday_multiplier=2.5,
               seasonal=[1.1, 1.4, 0.9, 1.0, 0.9, 0.8, 1.1, 1.1, 0.9, 1.2, 0.8, 0.8],
               services=f"Multilingual staff (ZH) at Kawaguchiko & Otsuki, {INBOUND}"),
    "US": dict(name="United States", base_share=5.0, holiday_multiplier=1.0,
               seasonal=[0.9, 0.8, 1.2, 1.2, 1.0, 0.9, 1.0, 0.9, 0.9, 1.2, 1.1, 1.0],
               services=f"Multilingual staff (EN) at Kawaguchiko & Otsuki, {INBOUND}"),
    "EU": dict(name="Europe", base_share=4.0, holiday_multiplier=1.0,
               seasonal=[0.7, 0.7, 1.0, 1.2, 1.0, 0.9, 1.2, 1.4, 1.1, 1.1, 0.9, 0.8],
               services=f"Multilingual staff (EN) at Kawaguchiko & Otsuki, {INBOUND}"),
    "OTHER": dict(name="Other", base_share=4.0, holiday_multiplier=1.0,
                  seasonal=[1.0] * 12, services=f"Multilingual staff (EN) at Kawaguchiko & Otsuki, {INBOUND}"),
}

# Japanese and East Asian travel peaks. Lunar New Year dates are hardcoded for the data range.
LUNAR_NEW_YEAR = [date(2024, 2, 10), date(2025, 1, 29)]
JP_PEAKS = [("Golden Week", (4, 29), 7), ("Obon Holiday", (8, 13), 4), ("New Year (Shōgatsu)", (12, 29), 6)]

# Per-location knobs.
#   domestic_bias:     how much more Japanese-heavy than the base mix
#   tourism_weight:    how strongly inbound peaks and the climbing season raise total volume
#   domestic_holiday:  total-volume effect of a Japanese holiday (Golden Week, Obon, Shōgatsu)
LOCATIONS = {
    "shinjuku":    dict(name="Shinjuku Expressway Bus Terminal", base=470, weekend_factor=1.15, domestic_bias=0.9, tourism_weight=0.5, domestic_holiday=1.35),
    "kawaguchiko": dict(name="Kawaguchiko Station",           base=440, weekend_factor=1.25, domestic_bias=0.8, tourism_weight=1.0, domestic_holiday=1.4),
    "otsuki":      dict(name="Otsuki Station",                base=350, weekend_factor=1.2,  domestic_bias=1.0, tourism_weight=0.4, domestic_holiday=1.3),
    "gotemba":     dict(name="Gotemba / Lake Yamanaka",       base=300, weekend_factor=1.4,  domestic_bias=0.9, tourism_weight=0.7, domestic_holiday=1.45),
}
# Fuji tourism seasonality: quiet late winter, Golden Week, summer climbing peak, autumn leaves.
MONTH_FACTOR = [0.8, 0.8, 0.9, 1.0, 1.05, 0.9, 1.0, 1.15, 0.95, 1.05, 1.1, 0.9]


def fetch_weather() -> dict[str, tuple[float, float]]:
    """Hourly temp/rain from Open-Meteo archive. Returns {} on any failure."""
    url = (
        "https://archive-api.open-meteo.com/v1/archive"
        f"?latitude={LAT}&longitude={LON}"
        f"&start_date={START_DATE}&end_date={END_DATE}"
        "&hourly=temperature_2m,rain&timezone=Asia%2FTokyo"
    )
    try:
        resp = httpx.get(url, timeout=30)
        resp.raise_for_status()
        h = resp.json()["hourly"]
        return {
            t: (temp, rain or 0.0)
            for t, temp, rain in zip(h["time"], h["temperature_2m"], h["rain"])
            if temp is not None
        }
    except Exception as e:
        print(f"Open-Meteo unavailable ({e}), using synthetic weather.")
        return {}


def synthetic_weather(ts: datetime) -> tuple[float, float]:
    """Fallback Fuji Five Lakes climate: cold winters, mild summers, rainy season and typhoons Jun-Sep."""
    day = ts.timetuple().tm_yday
    temp = 11 + 12 * math.sin((day - 124) / 365 * 2 * math.pi)
    temp += 5 * math.sin((ts.hour - 9) / 24 * 2 * math.pi) + random.gauss(0, 1.5)
    rain_chance = 0.3 if 6 <= ts.month <= 9 else 0.12
    rain = max(0.0, random.gauss(1.5, 2.0)) if random.random() < rain_chance else 0.0
    return round(temp, 1), round(rain, 1)


def scenario_weather(ts: datetime, temp: float, rain: float) -> tuple[float, float]:
    """The forecast week is dry except one rainy, low-visibility day (the cascade's weather pivot)."""
    if not TODAY <= ts.date() < TODAY + timedelta(days=7):
        return temp, rain
    if ts.date() == RAINY_DAY:
        return round(min(temp, 21.0), 1), (8.0 if 7 <= ts.hour <= 19 else 2.0)
    return temp, 0.0


def hour_shape(hour: int) -> float:
    """Day-trip pattern: outbound/arrival peak ~9, return peak ~17, small midday bump."""
    morning = math.exp(-0.5 * ((hour - 9) / 1.5) ** 2)
    evening = math.exp(-0.5 * ((hour - 17) / 2.0) ** 2)
    midday = 0.3 * math.exp(-0.5 * ((hour - 14) / 2.5) ** 2)
    return 0.1 + morning + evening + midday


def load_holidays() -> tuple[dict[date, set[str]], list[tuple]]:
    """Returns ({date: {nationalities on holiday}}, rows for holidays.csv)."""
    rows = []
    for year in range(START_DATE.year - 1, END_DATE.year + 1):  # Shōgatsu spills into January
        for name, (month, day), length in JP_PEAKS:
            rows += [(date(year, month, day) + timedelta(days=i), DOMESTIC, name) for i in range(length)]
    for lny in LUNAR_NEW_YEAR:
        rows += [(lny + timedelta(days=i), nat, "Lunar New Year") for nat in ("TW", "KR", "CN") for i in range(-1, 5)]
    rows = sorted(r for r in rows if START_DATE <= r[0] <= END_DATE)
    active: dict[date, set[str]] = {}
    for d, nat, _ in rows:
        active.setdefault(d, set()).add(nat)
    return active, [(d.isoformat(), nat, name) for d, nat, name in rows]


def daily_mix(d: date, on_holiday: set[str], loc: dict) -> tuple[np.ndarray, float]:
    """Nationality share vector for one location/day, plus the international demand factor."""
    m = d.month - 1
    weights, foreign_now, foreign_base = [], 0.0, 0.0
    for nat, p in PROFILES.items():
        w = p["base_share"] * p["seasonal"][m]
        if nat in on_holiday:
            w *= p["holiday_multiplier"]
        if nat == DOMESTIC:
            w *= loc["domestic_bias"]
        else:
            foreign_now += w
            foreign_base += p["base_share"]
        weights.append(w)
    weights = np.array(weights)
    # >1 when foreign visitors are above normal (their holidays / peak season)
    foreign_index = foreign_now / foreign_base
    demand = 1 + loc["tourism_weight"] * (foreign_index - 1)
    return weights / weights.sum(), demand


def generate():
    os.makedirs(DATA_DIR, exist_ok=True)
    random.seed(42)
    rng = np.random.default_rng(42)
    nats = list(PROFILES)

    holiday_map, holiday_rows = load_holidays()
    weather_api = fetch_weather()

    weather_rows, ridership_rows = [], []
    d = START_DATE
    while d <= END_DATE:
        on_holiday = holiday_map.get(d, set())
        is_weekend = d.weekday() >= 5
        month_factor = MONTH_FACTOR[d.month - 1]
        climbing = in_climbing_season(d)
        mixes = {lid: daily_mix(d, on_holiday, loc) for lid, loc in LOCATIONS.items()}

        for hour in range(24):
            ts = datetime(d.year, d.month, d.day, hour)
            iso = ts.strftime("%Y-%m-%dT%H:00")
            temp, rain = scenario_weather(ts, *(weather_api.get(iso) or synthetic_weather(ts)))
            weather_rows.append((iso, temp, rain))

            # heavy rain hides Mt. Fuji and keeps day-trippers home; icy roads (< -5C) slow highway buses
            weather_factor = (0.7 if rain > 5 else 0.85 if rain > 0.5 else 1.0) * \
                             (0.85 if temp < -5 else 1.0)

            for lid, loc in LOCATIONS.items():
                mix, demand = mixes[lid]
                total = loc["base"] * hour_shape(hour) * month_factor * demand * weather_factor
                if climbing:
                    total *= 1 + 0.15 * loc["tourism_weight"]
                if is_weekend:
                    total *= loc["weekend_factor"]
                if DOMESTIC in on_holiday:
                    total *= loc["domestic_holiday"]
                total = max(0, int(round(total * (1 + rng.normal(0, 0.08)))))

                # split the hourly total across nationalities (integer counts that sum to total)
                for nat, n in zip(nats, rng.multinomial(total, mix)):
                    ridership_rows.append((iso, lid, nat, int(n)))
        d += timedelta(days=1)

    def write(name, header, rows):
        path = os.path.join(DATA_DIR, name)
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(header)
            w.writerows(rows)
        print(f"{len(rows):>9,} rows -> {path}")

    write("ridership.csv", ["timestamp", "location", "nationality", "riders"], ridership_rows)
    write("weather.csv", ["timestamp", "temperature_c", "rain_mm"], weather_rows)
    write("holidays.csv", ["date", "country", "holiday_name"], holiday_rows)
    write("nationality_profiles.csv",
          ["nationality", "name", "base_share", "holiday_multiplier", "seasonal_pattern", "preferred_services"],
          [(n, p["name"], p["base_share"], p["holiday_multiplier"], json.dumps(p["seasonal"]), p["services"])
           for n, p in PROFILES.items()])


def self_check():
    """Taiwan share at Kawaguchiko must jump at Lunar New Year; domestic share stays ~55-70% in Obon week."""
    hub = LOCATIONS["kawaguchiko"]
    tw, jp = list(PROFILES).index("TW"), list(PROFILES).index("JP")
    normal, _ = daily_mix(date(2024, 11, 12), set(), hub)
    surge, demand = daily_mix(date(2025, 1, 30), {"TW", "KR", "CN"}, hub)
    assert surge[tw] > 1.7 * normal[tw], (surge[tw], normal[tw])
    assert demand > 1.0, demand
    assert abs(sum(p["base_share"] for p in PROFILES.values()) - 100) < 1e-9
    for lid, loc in LOCATIONS.items():
        for d, hol in [(date(2025, 8, 12), set()), (date(2025, 8, 14), {"JP"})]:
            share = daily_mix(d, hol, loc)[0][jp]
            assert 0.55 <= share <= 0.72, (lid, d, share)
    print(f"Self-check OK: Kawaguchiko Taiwan share {normal[tw]:.1%} (Nov) -> {surge[tw]:.1%} "
          f"(Lunar New Year), volume x{demand:.2f}")


if __name__ == "__main__":
    self_check()
    generate()
