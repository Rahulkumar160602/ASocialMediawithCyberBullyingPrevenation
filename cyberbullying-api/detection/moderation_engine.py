from detection.hybrid_model import hybrid_predict
from detection.word_detector import detect_abuse,fuzzy_abuse
from detection.phrase_detector import phrase_detector
from langdetect import detect


def moderation_pipeline(text):

    language = detect(text)

    score = hybrid_predict(text)

    abuse_level = detect_abuse(text)

    fuzzy_level = fuzzy_abuse(text)

    level = max(abuse_level,fuzzy_level)

    if phrase_detector(text):
        score += 0.25


    # strong abuse override
    if level == 3:

        return {
            "text":text,
            "language":language,
            "prediction":"CYBERBULLYING",
            "toxicity_score":0.95,
            "action":"BLOCK"
        }


    # moderate abuse
    if level == 2:

        return {
            "text":text,
            "language":language,
            "prediction":"POTENTIAL_BULLYING",
            "toxicity_score":0.7,
            "action":"REVIEW"
        }


    # ML decision
    if score > 0.75:

        prediction="CYBERBULLYING"
        action="BLOCK"

    elif score > 0.45:

        prediction="POTENTIAL_BULLYING"
        action="REVIEW"

    else:

        prediction="SAFE"
        action="ALLOW"

    return {

        "text":text,
        "language":language,
        "prediction":prediction,
        "toxicity_score":round(score,3),
        "action":action
    }