import joblib
import torch
from transformers import AutoTokenizer
from transformers import AutoModelForSequenceClassification

lr_model = joblib.load("models/lr_model.pkl")
svm_model = joblib.load("models/svm_model.pkl")
rf_model = joblib.load("models/rf_model.pkl")
tfidf = joblib.load("models/tfidf.pkl")

tokenizer = AutoTokenizer.from_pretrained("xlm-roberta-base")
transformer = AutoModelForSequenceClassification.from_pretrained("xlm-roberta-base")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

transformer.to(device)
transformer.eval()

weights = {
    "lr":0.89,
    "svm":0.88,
    "rf":0.88,
    "transformer":0.90
}


def transformer_score(text):

    inputs = tokenizer(
        text,
        return_tensors="pt",
        truncation=True,
        padding=True,
        max_length=64
    )

    inputs = {k:v.to(device) for k,v in inputs.items()}

    with torch.no_grad():
        outputs = transformer(**inputs)

    prob = torch.softmax(outputs.logits,dim=1)

    return prob[0][1].item()


def hybrid_predict(text):

    X = tfidf.transform([text])

    lr = lr_model.predict(X)[0]
    svm = svm_model.predict(X)[0]
    rf = rf_model.predict(X)[0]

    tr_score = transformer_score(text)

    tr = 1 if tr_score > 0.5 else 0
    score = (
        lr*weights["lr"] +
        svm*weights["svm"] +
        rf*weights["rf"] +
        tr*weights["transformer"]
    ) / sum(weights.values())

    return score