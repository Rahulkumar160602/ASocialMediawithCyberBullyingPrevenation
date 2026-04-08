import itertools

base_words = [
"motherfucker",
"asshole",
"bastard",
"retard",
"bitch",
"whore",
"slut",
"idiot",
"stupid",
"moron",
"loser",
"madarchod",
"bhosdike",
"chutiya",
"gandu",
"harami",
"kamine",
"kutte"
]

variations = [
"",
" ",
"_",
"-"
]

extra = [
"",
"s",
"er",
"ing",
"face",
"head",
"ass"
]

results = set()

for w in base_words:
    for v in variations:
        for e in extra:
            results.add(w + v + e)

# assign severity automatically
data = []

for word in results:

    if word in ["motherfucker","madarchod","bhosdike","chutiya"]:
        severity = 3
    elif word in ["idiot","stupid","moron","loser"]:
        severity = 2
    else:
        severity = 1

    data.append(f"{word},{severity}")

with open("data/abusive_words.txt","a",encoding="utf-8") as f:
    for line in data:
        f.write("\n"+line)

print("500+ abusive words generated")