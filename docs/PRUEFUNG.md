# QR Studio · Prüfung

Stand der eigenständigen HTML-Datei vom 21. Dezember 2026. SHA-256 von `index.html` ist `3b93cd0cff8527a7d418ecfb06b5c3d503f6323faa75dffafd510968f6fc6da9`. Die Datei enthält 1.069.083 Byte.

## So wurde geprüft

Die Anwendung wurde in einer frischen Kopie mit Node.js 24.19.0 aus den festgeschriebenen Abhängigkeiten gebaut. HTML, Symbolsammlung, lokale QR-Bibliothek und Lizenztexte wurden mit den eingecheckten Fassungen byteweise verglichen. Alle Tests verwenden Beispieldaten. Es wurde keine Überweisung ausgelöst.

| Prüfung | Beobachtung |
| --- | --- |
| Inhalte und Formate | 13 Node-Testgruppen einschließlich Zeichenkodierung, Trennzeichen in Feldwerten, Kontaktformaten, Kalenderdaten, XML-Ausgabe, Farbkontrast und QR-Kapazitäten |
| GiroCode | Die Varianten 001 und 002, offene Beträge, 0,01 € bis 999.999.999,99 €, BIC-Pflicht, RF-Prüfziffer, Zwecktext sowie der Übergang von 331 zu 332 Byte wurden geprüft. Die 331-Byte-Ausgabe verwendet Version 13-M. Falsche Prüfziffern, zu viele Dezimalstellen und unvereinbare Angaben führen zu einer Sperre. |
| Oberfläche | Chromium 161 und WebKit 27.2 mit lokal geöffneter HTML-Datei, nach dem Laden offline. Elf Inhaltstypen, Upload, eigenes Bild, Zuschnitt, Form, Farben, Transparenz, Rahmen, Projektdatei, QR-Leser, Offline-Kopie und Browserprüfung wurden bedient. |
| Ausgaben | Je 27 Dateien aus Chromium und Chrome sowie 26 aus WebKit aus der Bedienprüfung wurden mit ZXing-C++ nachgelesen. WebKit bot in dieser Umgebung keinen WebP-Encoder an. PNG, JPG, SVG und PDF wurden in beiden Browsern geprüft. Die GiroCode-PNGs wurden auf reine Schwarz-Weiß-Pixel ohne Transparenz geprüft. |
| Belastungsfälle | Je Browser 64 Durchläufe. Darunter sind alle 40 Versionen, alle acht Masken, 7.089 Ziffern, 4.296 alphanumerische Zeichen und 2.953 Byte sowie Bild- und Druckgrößen. Für 29 Downloads pro Browser wurde zusätzlich die Bytefolge unabhängig kontrolliert. |
| Foto | 180 gerenderte QR-Ausschnitte. Pro Browser drei Links, fünf Bildstufen, 320, 390 und 1.360 Pixel Fensterbreite und einfache oder doppelte Pixeldichte. Der unabhängige Leser prüft auf identische Bytes. |
| Touch | Je drei emulierte Touchprofile mit 320, 390 und 820 Pixel Breite in beiden Browsern. Eingaben, Abschnittswechsel, sichtbare Auswahl, Zuschnitt, große Vorschau, Dateiausgabe, Menü und Zurücksetzen. Alle zwölf Foto- und GiroCode-Dateien wurden zusätzlich unabhängig nachgelesen. |
| Weitere Funktionen | ZIP-Dateien mit PNG und SVG wurden entpackt und die Integrität geprüft. Die Serie lässt sich abbrechen. Bei einem Fehler wird die betroffene Zeile genannt. Der JSON-Import und die Offline-Datei wurden wieder geöffnet. Die Offline-Datei enthielt die Testeingaben nicht. |
| WebMCP | Chrome 159 und Chromium 161 mit aktivierter experimenteller Schnittstelle. Alle fünf registrierten Werkzeuge wurden mit `getTools` und `executeTool` aufgerufen. Die Proben decken gültige und ungültige Daten, Ablehnen, Bestätigung, blockierten Zweitvorschlag, SVG und die Trennung von privaten Feldwerten ab. |
| Layout | 156 Konfigurationen je Browser mit 13 Fensterbreiten zwischen 320 und 1.536 Pixeln, heller und dunkler Oberfläche, Dialogen, ausgeklappten Optionen, verschiedenen Inhalten und einer Probe mit 135 % Schriftgröße. Die gemessenen Elemente blieben innerhalb der getesteten Grenzen. |
| Zugänglichkeit | Je Browser zehn Ansichten mit axe-core 4.14.1 und den Tags WCAG 2 A/AA bis 2.2. Keine automatisch erkannten Verstöße in diesen Ansichten. Die Kontrastprüfung meldete auch manuell zu beurteilende Elemente. Separat berechnete 17 Text- und Hintergrundpaare je Farbschema erreichten mindestens 5,15∶1 im hellen und 7,15∶1 im dunklen Modus. |

Die App nutzt jsQR lokal. **Alle 342 unabhängigen Leseproben mit ZXing-C++ 2.3.0 stimmten bytegenau überein.** Dazu gehören 180 Bildschirmaufnahmen, 80 reguläre Ausgaben, drei Ausgaben des Papageitauchers, 58 Grenzfälle, 12 Touch-Downloads sowie neun Proben aus ZIP-Dateien, Druck und Zwischenablage. Bei SVG wurden die tatsächlichen Dateien im Browser gerastert, bei PDF mit Poppler. Bei Transparenz wurde über Weiß gelesen. Die Tests vergleichen auch Zeilenenden und UTF-8-Bytes und prüfen bei EPC den Fehlerkorrekturwert M.

## Eigenes Beispielmotiv

Die JPEG-Datei des [Papageitauchers](Motiv.md) ist in der HTML-Datei eingebettet. Nach der ersten Probe mit 320 Pixeln erhielt die ausgeblendete Beschriftung mehr Platz. Der Name und die Auswahl sind bei 320, 390 und 1.380 Pixeln in Chrome, Chromium und WebKit sichtbar. Die Offline-Kopie enthielt jeweils dasselbe JPEG und den unveränderten Beispiellink. Der [Bild-QR](QR-Studio.png) im Repository kommt direkt aus dem Chromium-Export und kodiert die Projektseite.

## Befunde und Korrekturen

- Ein stark vergrößertes und gedrehtes Bild bestand zunächst die Vorschau, der WebKit-Download blieb gesperrt. Die Prüfung bezieht nun die gewählte Ausgabegröße ein. Wenn nötig reduziert die App den Bildanteil oder die Logogröße und meldet das Ergebnis.
- Bei einer bestimmten Pixeldichte scheiterte das Rücklesen einer klassischen Ausgabe in Version 26. Der Leser probiert nun auch andere Abtastgrößen desselben Bildes. Dasselbe Verfahren hilft beim Lesen wieder geöffneter Foto-Codes.
- Auf schmalen Displays berührte der Schieberegler seine Beschriftung, große Schrift führte zu unnötigen Wortumbrüchen. Die Anordnung richtet sich jetzt nach der verfügbaren Breite. Die aktive Navigation berücksichtigt die Leseposition. Der zugängliche Name für „QR-Code lesen“ entspricht dem sichtbaren Text.
- Im ersten Fotovergleich verfehlte der unabhängige Leser einen Ausschnitt auf der höchsten Bildstufe. Die feinen Stufen nahe dem Maximum bewahren jetzt einen größeren Modulkern. Bei 92 % bleibt das Foto deutlich sichtbar.
- Lange eingefügte Eingaben werden einschließlich zusätzlicher Nachkommastellen geprüft. Eine stille Kürzung durch ein Längenlimit im Betragsfeld könnte sonst aus einem ungültigen Betrag einen gültigen machen.

## Gestaltung und Referenzen

Die Oberfläche trennt Inhalt, Gestaltung und Vorschau. Auf schmalen Geräten sind alle drei Bereiche über die untere Leiste erreichbar. Bei der Gestaltung wurden die Abschnitte zu Buttons, Textfeldern, segmentierten Steuerelementen, Layout und motorischer Zugänglichkeit im [Apple Design Skill von Peilin Wu](https://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b) und Abschnitt 14 der [Gestaltungsreferenz von Emil Kowalski](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design) herangezogen. Sichtbare Feldnamen, Tastaturfokus, 44-Pixel-Bedienflächen, reduzierte Bewegung und Systemfarben für beide Helligkeitsmodi unterstützen die Bedienung. Die tatsächlichen Farbpaare des Studios werden unabhängig von den Referenzfarben geprüft.

Die Zahlungsformate folgen der [EPC-Leitlinie EPC069-12](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation). Weitere Grundlagen sind die [ZXing-Formatübersicht](https://github.com/zxing/zxing/wiki/Barcode-Contents), [vCard 3.0](https://www.rfc-editor.org/rfc/rfc2426), [vCard 4.0](https://www.rfc-editor.org/rfc/rfc6350), [iCalendar](https://www.rfc-editor.org/rfc/rfc5545), [E-Mail](https://www.rfc-editor.org/rfc/rfc6068), [SMS](https://www.rfc-editor.org/rfc/rfc5724) und [Standort](https://www.rfc-editor.org/rfc/rfc5870). Die genaue Herkunft von Code, Icons und Beispielfoto ist im [Lizenzverzeichnis](../THIRD_PARTY.txt) dokumentiert.

## Reproduktion

Vorausgesetzt sind Node.js 24, npm, die von Playwright unterstützten Browser und für die Ausgabeprüfungen Poppler, unzip und Python mit Pillow sowie zxing-cpp. Keine dieser Abhängigkeiten ist für die fertig erstellte HTML-Datei nötig.

```sh
npm ci --ignore-scripts
npx playwright install chromium webkit
npm run vendor
npm run build
npm run test:all
# Zusätzlicher Durchlauf bei gesetztem CHROME
ENGINES=chrome node tests/browser.cjs
ENGINES=chrome node tests/motif.cjs
python3 -m venv .venv
.venv/bin/python -m pip install zxing-cpp==2.3.0 Pillow==11.3.0
.venv/bin/python tests/decode.py test-results
```

Mit `PROOF` lässt sich ein eigener leerer Ausgabeordner wählen. Für den zusätzlichen Lauf mit installiertem Chrome werden `CHROME` auf die ausführbare Datei und `WEBMCP_ENGINES` auf `chrome,chromium` gesetzt. Die Browserprogramme liegen in [tests](../tests/). Die Prüfung einer veröffentlichten Kopie ist separat möglich.

```sh
QR_URL=https://godmodeai2025.github.io/qr-studio/ PROOF=test-results/live node tests/live.cjs
.venv/bin/python tests/decode.py test-results/live
```

## Grenzen

Es wurden Browser und emulierte Touchgeräte verwendet. Die Ergebnisse garantieren keine Erkennung durch jede Handykamera, bei ungünstigem Licht, auf jedem Papier oder in einer bestimmten Bankanwendung. Die Bildschirmproben ersetzen keinen physischen Scan. Die Druckprüfung verwendet die Browser-Druckansicht und eine Chromium-PDF. Der Betriebssystem-Druckdialog und echte Drucker wurden nicht bedient. Der Schreibaufruf für das Bild wurde vor der Systemzwischenablage abgefangen und die PNG-Daten separat geprüft. Das Einfügen und Ablegen der Bilddaten wurde mit Testereignissen ausgelöst.

WebMCP war in den regulären Testprofilen nicht aktiviert. Die Schnittstellentests verwenden reale Browser-APIs mit aktivierten experimentellen Funktionen. Sie belegen keine Freigabe durch einen konkreten externen KI-Assistenten. Automatische Barrierefreiheitstests ersetzen keine vollständige Prüfung mit Assistenztechnik.
