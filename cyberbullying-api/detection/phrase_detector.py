from detection.text_preprocessing import clean_text

with open("data/harassment_phrases.txt", encoding="utf-8") as f:
    harassment_phrases = [p.strip() for p in f.readlines() if p.strip()]


def phrase_detector(text):

    text = clean_text(text)

    for phrase in harassment_phrases:

        phrase = clean_text(phrase)

        if phrase in text:
            return True

    return False