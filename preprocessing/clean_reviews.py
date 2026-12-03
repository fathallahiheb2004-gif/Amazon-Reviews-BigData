
import json
from pathlib import Path
from datetime import datetime, timezone

# Chemins des fichiers
INPUT_FILE = Path("dataset/raw/Appliances.jsonl")
OUTPUT_FILE = Path("dataset/processed/reviews_clean.jsonl")


def clean_reviews():

    # Créer le dossier processed s'il n'existe pas
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

    total = 0
    valid = 0
    invalid = 0

    # Lire les données ligne par ligne
    with INPUT_FILE.open("r", encoding="utf-8-sig") as source, \
         OUTPUT_FILE.open("w", encoding="utf-8") as destination:

        for line in source:
            total += 1

            try:
                review = json.loads(line)

                # Extraire les champs nécessaires
                parent_asin = review.get("parent_asin")
                rating = float(review.get("rating"))
                title = review.get("title") or ""
                text = review.get("text") or ""
                timestamp = int(review.get("timestamp"))

                # Vérifier les données
                if not parent_asin or not text.strip():
                    raise ValueError("Produit ou texte manquant")

                if not 1 <= rating <= 5:
                    raise ValueError("Note invalide")

                if timestamp <= 0:
                    raise ValueError("Date invalide")

                # Convertir la date en mois UTC
                review_date = datetime.fromtimestamp(
                    timestamp / 1000, tz=timezone.utc
                )

                # Créer un nouvel avis propre
                clean_review = {
                    "parent_asin": parent_asin,
                    "rating": rating,
                    "title": title.strip(),
                    "text": text.strip(),
                    "timestamp": timestamp,
                    "month": review_date.strftime("%Y-%m")
                }

                # Écrire le résultat en JSONL
                destination.write(
                    json.dumps(clean_review, ensure_ascii=False) + "\n"
                )

                valid += 1

            except (ValueError, TypeError, KeyError, json.JSONDecodeError):
                invalid += 1

    # Afficher le bilan
    print("===== PREPROCESSING SUMMARY =====")
    print(f"Total reviews  : {total}")
    print(f"Valid reviews  : {valid}")
    print(f"Invalid reviews: {invalid}")
    print(f"Output file    : {OUTPUT_FILE}")


if __name__ == "__main__":
    clean_reviews()
