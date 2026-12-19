# ALL DATA IS SYNTHETIC — this is a method demonstration.
from database import LOCATIONS, TODAY
from fleet import FLEET_SIZE, ROUND_TRIP_H, SEATS, TARGET_LOAD, departures, fleet_week, vans_needed


def test_departures_round_up():
    full = int(SEATS * TARGET_LOAD)
    assert [departures(n) for n in (0, 1, full, full + 1)] == [0, 1, 1, 2]


def test_more_demand_or_rain_never_means_fewer_vans():
    counts = [vans_needed({loc: n for loc in LOCATIONS}, 0.0) for n in range(0, 500, 7)]
    assert counts == sorted(counts)
    assert all(vans_needed({loc: n for loc in LOCATIONS}, 5.0) >= c for n, c in zip(range(0, 500, 7), counts))


def test_week_is_consistent():
    week = fleet_week()
    assert set(ROUND_TRIP_H) == set(LOCATIONS)
    assert len(week) == 7 and week[0]["date"] == TODAY.isoformat()
    for day in week:
        assert day["peak_vans"] == max(h["vans"] for h in day["hours"])
        assert day["short_hours"] == [h["hour"] for h in day["hours"] if h["vans"] > FLEET_SIZE]
        assert max(s["drivers"] for s in day["driver_shifts"]) == day["peak_vans"]
