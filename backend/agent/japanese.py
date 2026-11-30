# ALL DATA IS SYNTHETIC — this is a method demonstration.
"""Japanese names and phrasing shared by the briefing, the chat agent and the stand-up checklist.
The frontend keeps the same names in frontend/app/i18n.ts, so both sides say the same thing."""

NAMES = {
    # hubs
    "Shinjuku Expressway Bus Terminal": "バスタ新宿",
    "Otsuki Station": "大月駅",
    "Kawaguchiko Station": "河口湖駅",
    "Gotemba / Lake Yamanaka": "御殿場・山中湖",
    # group businesses
    "Fujigoko Loop Bus": "富士五湖エリア周遊バス",
    "Fuji-Q Highland (San-X Paradise & Q-STAGE)": "富士急ハイランド（サンエックス パラダイス・Q-STAGE）",
    "Mt. Fuji Panoramic Ropeway": "富士山パノラマロープウェイ",
    "Hotels & SADEN Sauna (Hotel Mt. Fuji Vignette Collection)": "ホテル・サ電サウナ（ホテルマウント富士 ヴィニェット コレクション）",
    "Station & Shimoyoshida Retail / F&B": "駅・下吉田の物販／飲食",
    # brands that appear inside sentences
    "San-X Paradise": "サンエックス パラダイス",
    "Fuji Hikosha": "富士飛行社",
    "Senritsu Meikyu": "戦慄迷宮",
    "SADEN sauna": "サ電サウナ",
    "Fujiyama Connect": "FUJIYAMA CONNECT",
    # travel peaks and season
    "Golden Week": "ゴールデンウィーク",
    "Obon Holiday": "お盆休み",
    "New Year (Shōgatsu)": "正月",
    "Lunar New Year": "旧正月（春節）",
    "Mt. Fuji Climbing Season": "富士山登山シーズン",
    # visitor groups
    "Japan (Domestic)": "日本（国内）",
    "Taiwan": "台湾",
    "South Korea": "韓国",
    "China": "中国",
    "United States": "アメリカ",
    "Europe": "ヨーロッパ",
    "Other": "その他",
}

WEEKDAY = {"Monday": "月", "Tuesday": "火", "Wednesday": "水", "Thursday": "木", "Friday": "金", "Saturday": "土",
           "Sunday": "日"}

REGION = {"Domestic": "国内", "East Asian": "東アジア", "Western": "欧米", "Other": "その他の海外"}

GLOSSARY = "\n".join(f"  {en} = {ja}" for en, ja in NAMES.items())

# Added to the chat agent's system prompt when the dashboard is in Japanese.
ANSWER_IN_JAPANESE = f"""
Language: answer in natural, polite Japanese (です・ます調). Use exactly these Japanese names:
{GLOSSARY}
Never add the English name in brackets after a Japanese name.
Write dates like 8月14日（木）. Count people with 人. Keep brand names such as Q-STAGE, Suica and PASMO as they are.
Location keys and SQL stay in English, but never show them in the answer.
"""


def day_label(date: str, weekday: str) -> str:
    """'2025-08-16', 'Saturday' -> '8月16日（土）'"""
    return f"{int(date[5:7])}月{int(date[8:10])}日（{WEEKDAY[weekday]}）"


def name(english: str) -> str:
    return NAMES.get(english, english)
