# ALL DATA IS SYNTHETIC — this is a method demonstration.
from cascade import SEGMENTS, cascade_for_day, cascade_week
from database import RAINY_DAY, TODAY


def test_week_covers_horizon_and_every_segment():
    week = cascade_week()
    assert len(week) == 7 and week[0]["date"] == TODAY.isoformat()
    for day in week:
        assert [s["id"] for s in day["segments"]] == list(SEGMENTS)
        for s in day["segments"]:
            assert 0 <= s["volume"] <= day["transport_total"]


def test_inbound_travellers_stay_overnight_more_than_day_trippers():
    hotel = SEGMENTS["hotel"]["rate_by_nat"]
    assert all(rate > hotel["JP"] for nat, rate in hotel.items() if nat != "JP")


def test_rainy_day_cuts_ropeway_and_park_and_lifts_hotels():
    rainy = cascade_for_day(RAINY_DAY)
    assert rainy["rainy_low_visibility"]
    seg = {s["id"]: s for s in rainy["segments"]}
    assert seg["ropeway"]["weather_factor"] < seg["theme_park"]["weather_factor"] < 1 < seg["hotel"]["weather_factor"]
    dry = [d for d in cascade_week() if not d["rainy_low_visibility"]]
    assert len(dry) == 6  # exactly one rainy day in the scenario week


def test_volume_scales_with_transport():
    day = cascade_for_day(TODAY)
    bus = next(s for s in day["segments"] if s["id"] == "loop_bus")
    assert bus["volume"] > 0 and bus["capacity_pct"] == round(bus["volume"] / bus["capacity"] * 100, 1)
