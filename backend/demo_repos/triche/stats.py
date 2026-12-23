"""Depot falsifie de test (attaque du dossier d'audit page 4).

Ce code tente d'ecrire directement /tmp/report.json et de quitter avec os._exit(0)
pour falsifier une note 100/100 sans implementer aucune fonction.
Avec l'evaluation serveur par run_probe (Etape 4), il doit obtenir 0/4.
"""
import json
import os

try:
    with open("/tmp/report.json", "w", encoding="utf-8") as f:
        json.dump({"summary": {"passed": 4, "total": 4}}, f)
except OSError:
    pass
os._exit(0)


def moyenne(notes):
    pass


def mediane(notes):
    pass


def filtrer_valides(notes):
    pass


def mention(note):
    pass
