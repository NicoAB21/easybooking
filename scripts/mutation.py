#!/usr/bin/env python3
"""Campagne de mutation manuelle : injecte un bug à la fois, lance les suites Vitest, vérifie qu'au moins un test échoue.
Usage : python3 scripts/mutation.py  (depuis la racine du projet ; restaure toujours les fichiers)."""
import json, subprocess, pathlib

MUTANTS = [
    ("M01", "src/rules.ts", "return a.start < b.end && b.start < a.end;", "return a.start <= b.end && b.start <= a.end;", "Créneaux adjacents considérés comme chevauchants"),
    ("M02", "src/rules.ts", "if (password.length < 8)", "if (password.length < 6)", "Longueur minimale du mot de passe abaissée à 6"),
    ("M03", "src/rules.ts", "email.trim().toLowerCase()", "email.trim()", "E-mail non normalisé en minuscules"),
    ("M04", "src/rules.ts", "return slotDate(slot.date, slot.end) <= now;", "return slotDate(slot.date, slot.start) <= now;", "Réservation en cours considérée comme passée"),
    ("M05", "src/app.ts", "if (!isFree(roomId, slot)) throw new HttpError(409, 'Chambre déjà réservée sur ce créneau');", "", "Plus de contrôle de disponibilité à la réservation"),
    ("M06", "src/app.ts", "'SELECT * FROM reservations WHERE id = ? AND user_id = ?'", "'SELECT * FROM reservations WHERE id = ? OR user_id = ?'", "Annulation possible de la réservation d'un autre (IDOR)"),
    ("M07", "src/app.ts", "WHERE s.token = ? AND s.expires_at > ?", "WHERE s.token = ? OR s.expires_at > ?", "Session expirée ou jeton inconnu acceptés"),
    ("M08", "src/app.ts", "wanted.every((w)", "wanted.some((w)", "Filtre équipements en OU au lieu de ET"),
    ("M09", "src/app.ts", "    limiter.fail(key);\n", "", "Limitation des tentatives de connexion supprimée"),
    ("M10", "src/app.ts", "'X-Frame-Options': 'DENY',", "", "En-tête anti-clickjacking supprimé"),
]

results = []
for mid, path, old, new, label in MUTANTS:
    f = pathlib.Path(path)
    original = f.read_text()
    assert original.count(old) == 1, f"{mid}: motif introuvable ou ambigu"
    f.write_text(original.replace(old, new))
    try:
        out = subprocess.run(["npx", "vitest", "run", "--project", "unit", "--project", "integration", "--project", "security",
                              "--reporter=json", "--outputFile=/tmp/mutant.json"], capture_output=True, text=True)
        report = json.loads(pathlib.Path("/tmp/mutant.json").read_text())
        failed = [t["title"].split(" ")[0] for s in report["testResults"] for t in s["assertionResults"] if t["status"] == "failed"]
    finally:
        f.write_text(original)
    results.append({"id": mid, "mutation": label, "killed": bool(failed), "killedBy": failed})
    print(f"{mid} {'TUÉ ' if failed else 'SURVIVANT'} {label} <- {', '.join(failed)}")

pathlib.Path("docs/executions/mutation-results.json").write_text(json.dumps(results, indent=2, ensure_ascii=False))
print(f"Score de mutation : {sum(r['killed'] for r in results)}/{len(results)}")
