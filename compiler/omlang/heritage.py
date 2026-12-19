"""Indian heritage as data: texts, periods and contributions.

Every date here is approximate and is stored as text, not as a number, so a
program cannot mistake a range for a precise year. No verses are included:
a verse quoted from memory is a wrong claim about a sacred text, and the
only honest way to ship verse text is to take it from a file the user
supplies.
"""

from .values import BuiltinRef


def _fn(name, function):
    return BuiltinRef(name, function)


# name, kind, language, approximate date, size or shape, what it is
TEXTS = [
    ("Rigveda", "veda", "Vedic Sanskrit", "c. 1500-1200 BCE", "10 mandalas, 1028 hymns",
     "the oldest of the four Vedas, hymns to the gods"),
    ("Samaveda", "veda", "Vedic Sanskrit", "c. 1200-1000 BCE", "two parts, melodies",
     "the Veda of song, the root of Indian music"),
    ("Yajurveda", "veda", "Vedic Sanskrit", "c. 1200-900 BCE", "prose and verse formulas",
     "the Veda of ritual formulas"),
    ("Atharvaveda", "veda", "Vedic Sanskrit", "c. 1200-900 BCE", "20 books, ~730 hymns",
     "the Veda of everyday life: healing, charms, kingship"),
    ("Upanishads", "philosophy", "Sanskrit", "c. 800-200 BCE", "13 principal texts",
     "the closing part of the Vedas, on the self and the absolute"),
    ("Mahabharata", "epic", "Sanskrit", "c. 400 BCE-400 CE", "18 parvas, ~100,000 verses",
     "the longest epic ever composed, and the source of the Gita"),
    ("Bhagavad Gita", "epic", "Sanskrit", "c. 200 BCE-200 CE", "18 chapters, 700 verses",
     "Krishna's counsel to Arjuna, inside the Mahabharata"),
    ("Ramayana", "epic", "Sanskrit", "c. 500-100 BCE", "7 kandas, ~24,000 verses",
     "attributed to Valmiki, the story of Rama"),
    ("Arthashastra", "treatise", "Sanskrit", "c. 4th century BCE", "15 books",
     "Kautilya on statecraft, economy and war"),
    ("Natyashastra", "treatise", "Sanskrit", "c. 200 BCE-200 CE", "36 chapters",
     "Bharata on drama, dance and music"),
    ("Charaka Samhita", "medicine", "Sanskrit", "c. 100 CE", "8 sections",
     "the founding text of Ayurveda on the body and its treatment"),
    ("Sushruta Samhita", "medicine", "Sanskrit", "c. 600 BCE-100 CE", "6 sections",
     "surgery, instruments and reconstruction"),
    ("Panchatantra", "fable", "Sanskrit", "c. 300 BCE-300 CE", "5 books",
     "Vishnu Sharma's animal fables, translated across the world"),
    ("Abhijnanashakuntalam", "drama", "Sanskrit", "c. 5th century CE", "7 acts",
     "Kalidasa's play, among the first Indian works translated into English"),
    ("Aryabhatiya", "mathematics", "Sanskrit", "499 CE", "4 chapters, 121 verses",
     "Aryabhata on numbers, planets and the earth's rotation"),
    ("Brahmasphutasiddhanta", "mathematics", "Sanskrit", "628 CE", "25 chapters",
     "Brahmagupta, where zero becomes a number with rules"),
    ("Lilavati", "mathematics", "Sanskrit", "1150 CE", "13 chapters",
     "Bhaskara II's arithmetic, taught through verse problems"),
    ("Sangam literature", "poetry", "Tamil", "c. 300 BCE-300 CE", "eight anthologies",
     "the earliest Tamil poems, on love and war"),
    ("Tolkappiyam", "grammar", "Tamil", "c. 300 BCE-200 CE", "3 books",
     "the oldest surviving Tamil grammar"),
]

# name, approximate span, region, what it was
PERIODS = [
    ("Indus Valley Civilisation", "c. 3300-1300 BCE", "north-west",
     "planned cities, drains, seals and a script still unread"),
    ("Vedic period", "c. 1500-500 BCE", "north",
     "the Vedas composed, iron in use, kingdoms forming"),
    ("Mahajanapadas", "c. 600-345 BCE", "north",
     "sixteen great states, and the rise of Buddhism and Jainism"),
    ("Maurya Empire", "321-185 BCE", "most of the subcontinent",
     "Chandragupta and Ashoka; the first near-unified state"),
    ("Gupta Empire", "c. 320-550 CE", "north",
     "called a golden age: mathematics, astronomy, literature"),
    ("Chola dynasty", "c. 300 BCE-1279 CE", "south",
     "sea trade to south-east Asia, and the great temples"),
    ("Delhi Sultanate", "1206-1526", "north",
     "five dynasties, and the building of Delhi"),
    ("Vijayanagara", "1336-1646", "south",
     "Hampi, and a last great southern empire"),
    ("Mughal Empire", "1526-1857", "most of the subcontinent",
     "architecture, painting, and a centralised revenue system"),
    ("British rule", "1757-1947", "the whole subcontinent",
     "company rule, then the crown; railways, famine and unrest"),
    ("Independence", "15 August 1947", "the whole subcontinent",
     "the end of colonial rule, and the partition"),
    ("Republic", "26 January 1950", "the whole subcontinent",
     "the constitution comes into force"),
]

# what, who or where, approximate date, why it matters
CONTRIBUTIONS = [
    ("Zero as a number", "Brahmagupta, 628 CE",
     "not a place-holder but a number with rules for arithmetic"),
    ("Decimal place value", "India, c. 500 CE",
     "the system the world counts in, carried west through the Arabs"),
    ("Pythagorean triples", "Baudhayana's Sulba Sutras, c. 800 BCE",
     "triples listed for altar construction, centuries before Pythagoras"),
    ("Binary numbers", "Pingala's Chandahshastra, c. 300 BCE",
     "combinations of long and short syllables, counted in two states"),
    ("Fibonacci sequence", "Pingala, then Hemachandra, c. 1150 CE",
     "the same recurrence, used to count metre"),
    ("Earth rotates", "Aryabhata, 499 CE",
     "he said the apparent motion of the stars is the earth turning"),
    ("Cause of eclipses", "Aryabhata, 499 CE",
     "shadows, not a demon swallowing the sun"),
    ("Surgery", "Sushruta, c. 600 BCE",
     "instruments, procedures, and reconstruction of the nose"),
    ("Ayurveda", "Charaka and Sushruta",
     "a system of medicine built on diagnosis and lifestyle"),
    ("Yoga", "codified by Patanjali, c. 400 CE",
     "a discipline of body and mind, now practised worldwide"),
    ("Chess", "chaturanga, c. 6th century CE",
     "the board game that travelled to Persia and then to Europe"),
    ("Wootz steel", "south India, c. 300 BCE",
     "crucible steel, exported and famous as Damascus steel"),
    ("Iron pillar of Delhi", "c. 400 CE",
     "1600 years in the rain and barely rusted"),
    ("Stepwells", "Gujarat and Rajasthan, c. 600-1500 CE",
     "architecture that stores and cools water"),
    ("Cotton cloth", "India, from antiquity",
     "spun and woven here long before Europe had it"),
]


def _pick(rows, key, value):
    wanted = str(value).strip().lower()
    for row in rows:
        if str(row[key]).lower() == wanted:
            return row
    return None


def _text_details(name):
    row = _pick(TEXTS, 0, name)
    if row is None:
        return "no text called " + str(name)
    return "\n".join([
        row[0] + " (" + row[1] + ")",
        "language: " + row[2] + ", date: " + row[3],
        "size: " + row[4],
        "what it is: " + row[5],
    ])


def _search(word):
    wanted = str(word).strip().lower()
    found = []
    for row in TEXTS:
        if any(wanted in str(cell).lower() for cell in row):
            found.append({"kind": "text", "name": row[0], "note": row[5]})
    for row in PERIODS:
        if any(wanted in str(cell).lower() for cell in row):
            found.append({"kind": "period", "name": row[0], "note": row[3]})
    for row in CONTRIBUTIONS:
        if any(wanted in str(cell).lower() for cell in row):
            found.append({"kind": "contribution", "name": row[0], "note": row[2]})
    return found



def _period_details(name):
    row = _pick(PERIODS, 0, name)
    if row is None:
        return None
    return {"name": row[0], "span": row[1], "region": row[2], "note": row[3]}


def _contribution_details(name):
    row = _pick(CONTRIBUTIONS, 0, name)
    if row is None:
        return None
    return {"what": row[0], "who": row[1], "why": row[2]}


HERITAGE = {
    "textCount": _fn("heritage.textCount", lambda: len(TEXTS)),
    "texts": _fn("heritage.texts", lambda: [
        {"name": t[0], "kind": t[1], "language": t[2], "date": t[3], "size": t[4], "note": t[5]}
        for t in TEXTS
    ]),
    "text": _fn("heritage.text", _text_details),
    "periods": _fn("heritage.periods", lambda: [
        {"name": p[0], "span": p[1], "region": p[2], "note": p[3]} for p in PERIODS
    ]),
    "period": _fn("heritage.period", _period_details),
    "contributions": _fn("heritage.contributions", lambda: [
        {"what": c[0], "who": c[1], "why": c[2]} for c in CONTRIBUTIONS
    ]),
    "contribution": _fn("heritage.contribution", _contribution_details),
    "search": _fn("heritage.search", _search),
    "counts": _fn("heritage.counts", lambda: {
        "texts": len(TEXTS), "periods": len(PERIODS), "contributions": len(CONTRIBUTIONS),
    }),
}
