# ALL DATA IS SYNTHETIC — this is a method demonstration.
from agent import briefing
from agent.briefing import SITE_ACTIONS, SITE_ACTIONS_JA, build_facts, template_ja, translation_problems, ungrounded_numbers, wrong_claims
from database import LOCATIONS, RAINY_DAY


def test_checklist_has_one_entry_per_hub_in_corridor_order():
    prepare = build_facts()["prepare"]
    assert [p["hub"] for p in prepare] == list(LOCATIONS.values())
    for p, action in zip(prepare, SITE_ACTIONS.values()):
        assert p["actions"][0] == action  # standing action first, then day-specific extras


def test_rain_day_action_goes_to_the_arrival_hub_only():
    rain_day = f"{RAINY_DAY:%a} {RAINY_DAY.day}:"
    by_hub = {p["hub"]: p["actions"] for p in build_facts()["prepare"]}
    assert any(a.startswith(rain_day) and "rain" in a for a in by_hub["Kawaguchiko Station"])
    assert not any("rain" in a for hub, acts in by_hub.items() if hub != "Kawaguchiko Station" for a in acts)


def test_checklist_numbers_are_grounded():
    facts = build_facts()
    text = "\n".join(a for p in facts["prepare"] for a in p["actions"])
    assert ungrounded_numbers(text, facts) == []


def test_japanese_briefing_matches_the_english_one():
    en, ja = build_facts("en")["prepare"], build_facts("ja")["prepare"]
    assert [(p["hub"], len(p["actions"])) for p in en] == [(p["hub"], len(p["actions"])) for p in ja]
    assert list(SITE_ACTIONS) == list(SITE_ACTIONS_JA) == list(LOCATIONS)
    text = template_ja(build_facts("ja"))
    assert ungrounded_numbers(text, build_facts("ja")) == []


def _pivot_text(facts, lang):
    changes = {**facts["weather_pivot"]["rain_down_pct"], **facts["weather_pivot"]["rain_up_pct"]}
    return " ".join(f"{briefing.ja.name(n) if lang == 'ja' else n} ({c})" for n, c in changes.items())


def test_wrong_claims_rejects_mistakes_the_number_check_misses():
    facts = build_facts("ja")
    good = ("8月16日（土）がピークで、御殿場・山中湖が上限を超えます。8月13日（水）と8月15日（金）は前週の同じ曜日より増えます。"
            "8月14日（木）は雨です。4拠点合計で26,548人です。") + _pivot_text(facts, "ja")
    assert wrong_claims(good, facts, "ja") == []
    assert wrong_claims(good.replace("前週の同じ曜日", "前年同日"), facts, "ja") == ["compares with last year"]
    assert wrong_claims(good.replace("8月13日（水）と", ""), facts, "ja") == ["missing day 8月13日"]
    assert wrong_claims("全拠点と関連事業者が上限を超えます。" + good, facts, "ja") == ["says all hubs are over their limit"]
    good_en = "Saturday 16 August is the peak. 13 August, 15 August and rainy 14 August, across all four hubs. " + _pivot_text(facts, "en")
    assert wrong_claims(good_en.replace("Mt. Fuji Panoramic Ropeway", "a business"), facts) == ["missing Mt. Fuji Panoramic Ropeway -70%"]
    assert wrong_claims(good_en, facts) == []
    assert wrong_claims(good_en + " All hubs will be over their limit.", facts) == ["says all hubs are over their limit"]


def test_translation_must_keep_every_number():
    facts = build_facts("ja")
    english = "Today 26,548 people. Saturday 16 August is the peak. 13 August, 15 August; rain on 14 August. " + _pivot_text(facts, "en")
    good = "本日は26,548人です。8月16日（土）が今週のピーク日です。8月13日（水）、8月15日（金）、8月14日（木）は雨です。" + _pivot_text(facts, "ja")
    assert translation_problems(good, english, facts) == []
    assert translation_problems(good + "河口湖Station", english, facts) == ["untranslated Station"]
    assert "lost number 26548" in translation_problems(good.replace("26,548人", "多くの人"), english, facts)
    assert "number 99999" in translation_problems(good + "99,999人", english, facts)
    assert "calls today the peak" in translation_problems(good.replace("今週のピーク", "本日のピーク"), english, facts)


def test_saved_briefing_is_checked_and_only_used_for_its_own_facts():
    texts = {}
    for lang in ("en", "ja"):
        facts = build_facts(lang)
        texts[lang] = briefing._approved(lang, facts)
        assert texts[lang], f"no saved {lang} briefing for the current data: run python -m agent.briefing --save"
        assert briefing._approved(lang, {**facts, "today_total_riders": 1}) is None  # data changed -> not used
    assert ungrounded_numbers(texts["en"], build_facts("en")) + wrong_claims(texts["en"], build_facts("en")) == []
    assert translation_problems(texts["ja"], texts["en"], build_facts("ja")) == []


def test_checklist_shows_each_hubs_own_surge():
    facts = build_facts("en")
    by_hub = {p["hub"]: [a for a in p["actions"] if "surge" in a] for p in facts["prepare"]}
    for hub, lines in by_hub.items():
        own = [s["ratio"] for s in briefing.get_nationality_surge(facts["date"], 7)["surges"] if s["location_name"] == hub]
        assert bool(lines) == bool(own)
        for r in {min(own), max(own)} if own else ():
            assert any(str(r) in line for line in lines), (hub, r, lines)
    kawaguchiko = " ".join(by_hub["Kawaguchiko Station"])
    assert "1.5x normal" in kawaguchiko and "1.7" not in kawaguchiko  # 1.7 belongs to Gotemba


def test_todays_total_is_the_sum_of_the_hub_cards():
    facts = build_facts("en")
    hubs = [briefing.get_forecast(loc, facts["date"])["total_riders"] for loc in LOCATIONS]
    assert facts["today_total_riders"] == sum(hubs)
