# Lohbrück Bau

Demo-Projekt mit einem erfundenen Bauunternehmen. Vite, React, Tailwind, Vercel-Funktionen, Composio (Gmail, Google Drive), Trigger.dev.

## Starten

```
npm install
npm run dev        # http://localhost:5217
```

Ohne Schlüssel ausprobieren: `.env.example` nach `.env` kopieren, `PROBELAUF=1` und eine Adresse bei `DEMO_POSTFACH` eintragen. Bewerbung und Kontakt schreiben dann nur Dateien nach `.probelauf/`.

## Einrichten

1. Werte in `.env` eintragen (siehe `.env.example`). Nur eigene Testkonten.
2. `npm run google` öffnet die Anmeldung für Gmail und Google Drive und prüft die verwendeten Funktionen. Verschickt nichts.
3. `npm run rechnung:tasks` in einem zweiten Fenster, dann laufen Rechnungen lokal.
4. Online: `npm run rechnung:deploy`, danach dieselben Werte in Vercel eintragen. `TRIGGER_SECRET_KEY` ist dort der für Production.

Ändert sich `DEMO_POSTFACH` oder ein Composio-Wert, muss `npm run rechnung:deploy` noch einmal laufen.

## Was passiert beim Absenden?

| Seite | Schnittstelle | Ablauf |
|---|---|---|
| Kontakt | `/api/kontakt` | PDF, zwei Mails, Drive „Lohbrück Demo/Anfragen“ |
| `/bewerbung` | `/api/bewerbung` | Mappe als PDF, zwei Mails, Drive „Lohbrück Demo/Bewerbungen/…“ |
| `/rechnung` | `/api/rechnung` | Trigger.dev: PDF mit ZUGFeRD, zwei Mails, Drive „Lohbrück Demo/Rechnungen/Jahr“ |

`server/demo.ts` ersetzt jeden Empfänger durch `DEMO_POSTFACH`. Fehlt der Wert, wird nichts verschickt.
`server/schutz.ts` prüft Herkunft, verstecktes Feld, Mindestzeit und Anfragelimit (5 je Anschluss in 10 Minuten, 50 am Tag). Online braucht das Limit Upstash, sonst wird nicht gesendet.

## Prüfen

```
npm run typecheck && npm run rechnung:typecheck
npm test && npm run rechnung:test
npm run probelauf && npm run rechnung:probelauf   # PDFs und Mails ansehen in .probelauf/
```

Bildquellen: `CREDITS.md`
