"""Multilingual grocery vocabulary: English, Urdu, Pashto, Sindhi, Saraiki.

Item aliases are keyed by the English item name in data/catalog.json.
Where a language commonly uses Urdu loanwords in everyday shopping, those
forms are included too, because that is how people actually speak.
"""

# item name -> {lang: [aliases]}
ITEM_ALIASES = {
    "Cheeni (Sugar)": {"ps": ["بوره", "bura"], "sd": ["کنڊ", "khand"], "skr": ["کھنڈ", "khand"]},
    "Atta (Flour)": {"ps": ["اوړه", "ora"], "sd": ["اٽو", "ato"], "skr": ["آٹا"]},
    "Chawal (Rice)": {"ps": ["وريجې", "wrije"], "sd": ["چانور", "chanwar"], "skr": ["چاول"]},
    "Chai Patti (Tea)": {"ps": ["چای", "chai", "چای پتي", "پتي"], "sd": ["چانهه", "chanh", "چانهه پتي", "پتي"], "skr": ["چاہ", "chah", "چاہ پتی", "پتی"]},
    "Doodh (Milk)": {"ps": ["شيدې", "shide"], "sd": ["کير", "kheer"], "skr": ["کھیر", "kheer"]},
    "Anday (Eggs)": {"ps": ["هګۍ", "hagay"], "sd": ["آنا", "ana"], "skr": ["آنڈے", "anday"]},
    "Ghee": {"ps": ["غوړي", "ghori"], "sd": ["گيهه", "ghee"], "skr": ["گھیو", "ghyo"]},
    "Tail (Cooking Oil)": {"ps": ["تېل", "tel"], "sd": ["تيل", "tel"], "skr": ["تیل"]},
    "Daal Chana": {"ps": ["دال"], "sd": ["دال"], "skr": ["دال"]},
    "Namak (Salt)": {"ps": ["مالګه", "malga"], "sd": ["لوڻ", "loon"], "skr": ["لونڑ", "loonr"]},
    "Laal Mirch (Red Chilli)": {"ps": ["مرچ"], "sd": ["مرچ"], "skr": ["مرچ"]},
    "Haldi (Turmeric)": {"ps": ["کورکمن", "kurkaman"], "sd": ["هيڊ", "hed"], "skr": ["ہلدی"]},
    "Sabun (Soap)": {"ps": ["صابن"], "sd": ["صابڻ", "sabun"], "skr": ["صابن"]},
    "Shampoo": {"ps": ["شامپو"], "sd": ["شيمپو"], "skr": ["شیمپو"]},
    "Bread": {"ps": ["ډوډۍ", "dodai"], "sd": ["ڊبل روٽي"], "skr": ["روٹی"]},
    "Dahi (Yogurt)": {"ps": ["مستې", "maste"], "sd": ["ڏهي", "dahi"], "skr": ["دہی"]},
    "Aloo (Potato)": {"ps": ["کچالو", "kachalu"], "sd": ["پٽاٽو", "patato"], "skr": ["آلو"]},
    "Pyaaz (Onion)": {"ps": ["پياز", "pyaz"], "sd": ["بصر", "basar"], "skr": ["گنڈھے", "gandhe"]},
    "Tamatar (Tomato)": {"ps": ["روميان", "rumyan"], "sd": ["ٽماٽو", "tamato"], "skr": ["ٹماٹر"]},
    "Murghi (Chicken)": {"ps": ["چرګ", "charg"], "sd": ["ڪڪڙ", "kukar"], "skr": ["ککڑ", "kukar"]},
    "Gosht (Beef)": {"ps": ["غوښه", "ghwakha"], "sd": ["گوشت"], "skr": ["گوشت"]},
    "Biscuit": {"ps": ["بسکټ"], "sd": ["بسڪٽ"], "skr": ["بسکٹ"]},
    "Juice": {"ps": ["جوس"], "sd": ["جوس"], "skr": ["جوس"]},
    "Pani (Water)": {"ps": ["اوبه", "oba"], "sd": ["پاڻي", "pani"], "skr": ["پانڑی", "panri"]},
    "Makhan (Butter)": {"ps": ["کوچ", "koch"], "sd": ["مکڻ", "makhan"], "skr": ["مکھن"]},
    "Nimbu (Lemon)": {"ps": ["ليمو", "limu"], "sd": ["ليمون"], "skr": ["لیموں"]},
    "Seb (Apple)": {"ps": ["مڼه", "mana"], "sd": ["صوف", "soof"], "skr": ["سیب"]},
    "Kela (Banana)": {"ps": ["کېله", "kela"], "sd": ["ڪيلو", "kelo"], "skr": ["کیلا"]},
    "Adrak (Ginger)": {"ps": ["ادرک"], "sd": ["ادرڪ"], "skr": ["ادرک"]},
    "Lehsan (Garlic)": {"ps": ["هوږه", "hoga"], "sd": ["ٿوم", "thom"], "skr": ["تھوم", "thom"]},
    "Hari Mirch (Green Chilli)": {"ps": ["شنه مرچ"], "sd": ["سائي مرچ"], "skr": ["ساوی مرچ"]},
    "Surf (Detergent)": {"ps": ["سرف"], "sd": ["سرف"], "skr": ["سرف"]},
}

NUMBERS = {
    "en": {1: ["one"], 2: ["two"], 3: ["three"], 4: ["four"], 5: ["five"], 6: ["six"], 7: ["seven"], 8: ["eight"], 9: ["nine"], 10: ["ten"], 0.5: ["half"]},
    "ur": {1: ["ek", "ایک"], 2: ["do", "دو"], 3: ["teen", "تین"], 4: ["chaar", "چار"], 5: ["paanch", "پانچ"], 6: ["chhe", "چھ"], 7: ["saat", "سات"], 8: ["aath", "آٹھ"], 9: ["nau", "نو"], 10: ["das", "دس"], 0.5: ["aadha", "آدھا"], 0.25: ["pao", "پاؤ"], 1.25: ["sava", "سوا"], 1.5: ["derh", "ڈیڑھ"], 2.5: ["dhai", "ڈھائی"]},
    "ps": {1: ["يو", "yo"], 2: ["دوه", "dwa"], 3: ["درې", "dre"], 4: ["څلور", "tsalor"], 5: ["پنځه", "pinza"], 6: ["شپږ", "shpag"], 7: ["اووه", "owa"], 8: ["اته", "ata"], 9: ["نهه", "naha"], 10: ["لس", "las"], 0.5: ["نيم", "nim"]},
    "sd": {1: ["هڪ", "hik"], 2: ["ٻه", "ba"], 3: ["ٽي", "te"], 4: ["چار", "char"], 5: ["پنج", "panj"], 6: ["ڇهه", "chhah"], 7: ["ست", "sat"], 8: ["اٺ", "ath"], 9: ["نو", "no"], 10: ["ڏهه", "dah"], 0.5: ["اڌ", "adh"]},
    "skr": {1: ["ہک", "hik"], 2: ["ڈو", "do"], 3: ["ترے", "tray"], 4: ["چار"], 5: ["پنج"], 6: ["چھی", "chhee"], 7: ["ست"], 8: ["اٹھ"], 9: ["نوں", "noon"], 10: ["ڈاہ", "dah"], 0.5: ["ادھ", "adh"]},
}

UNITS = {
    "en": {"kg": ["kg", "kilo", "kilogram"], "gram": ["gram", "grams", "g"], "darjan": ["dozen"], "packet": ["packet", "pack"], "bottle": ["bottle"], "liter": ["liter", "litre", "l"], "piece": ["piece", "pieces"]},
    "ur": {"kg": ["kilo", "کلو"], "gram": ["gram", "گرام"], "darjan": ["darjan", "درجن"], "packet": ["packet", "پیکٹ"], "bottle": ["bottle", "بوتل"], "liter": ["liter", "لیٹر"], "piece": ["adad", "عدد", "piece"]},
    "ps": {"kg": ["کيلو", "kilo"], "gram": ["ګرام"], "darjan": ["درجن"], "packet": ["پاکټ", "packet"], "bottle": ["بوتل"], "liter": ["ليټر"], "piece": ["دانه", "dana"]},
    "sd": {"kg": ["ڪلو", "kilo"], "gram": ["گرام"], "darjan": ["درجن"], "packet": ["پيڪٽ", "packet"], "bottle": ["بوتل"], "liter": ["ليٽر"], "piece": ["عدد"]},
    "skr": {"kg": ["کلو", "kilo"], "gram": ["گرام"], "darjan": ["درجن"], "packet": ["پیکٹ", "packet"], "bottle": ["بوتل"], "liter": ["لیٹر"], "piece": ["عدد"]},
}

# value lookup used by the browser app to convert a QTY token the model found
QTY_VALUES = {}
for _lang, _nums in NUMBERS.items():
    for _val, _words in _nums.items():
        for _w in _words:
            QTY_VALUES[_w] = _val

UNIT_CANONICAL = {}
for _lang, _units in UNITS.items():
    for _canon, _words in _units.items():
        for _w in _words:
            UNIT_CANONICAL[_w] = _canon
