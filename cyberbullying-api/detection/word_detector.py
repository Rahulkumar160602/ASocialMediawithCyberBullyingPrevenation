import csv
from rapidfuzz import fuzz

abusive_words = {}

with open("data/abusive_words.txt", encoding="utf-8") as f:

    reader = csv.reader(f)

    for row in reader:

        # skip empty rows
        if len(row) != 2:
            continue

        word = row[0].strip()
        severity = int(row[1].strip())

        abusive_words[word] = severity


def detect_abuse(text):

    text = text.lower()
    severity = 0

    for word, level in abusive_words.items():

        if word in text:
            severity = max(severity, level)

    return severity


def fuzzy_abuse(text):

    text = text.lower()
    severity = 0

    for word, level in abusive_words.items():

        score = fuzz.partial_ratio(word, text)

        if score > 85:
            severity = max(severity, level)

    return severity