# glas-wasser

Mini Side-Scroller im Stil von Rick Dangerous, umgesetzt mit HTML5 Canvas und Vanilla JavaScript. Alle Grafiken werden prozedural gezeichnet; es gibt keine externen Assets oder Abhängigkeiten.

## Starten

Starte im Repository einen einfachen statischen Server, zum Beispiel:

```bash
python3 -m http.server 8000
```

Öffne anschließend [http://localhost:8000](http://localhost:8000).

## Steuerung

- **Links/Rechts** oder **A/D**: Laufen
- **Space**, **W** oder **Pfeil nach oben**: Springen
- **X** oder **J**: Schießen
- **R**: Neustart
- **Enter** oder Klick auf das Spiel: Starten

## Ziel

Sammle alle sechs Schätze und erreiche danach den Ausgang am Levelende. Gegner kosten bei Berührung einen Lebenspunkt. Falle in eine Grube oder verliere alle Lebenspunkte, endet das Spiel.
