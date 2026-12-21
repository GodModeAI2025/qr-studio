# QR Studio

**[QR Studio im Browser öffnen](https://godmodeai2025.github.io/qr-studio/)** · [Bild-QR ansehen](docs/QR-Studio.png) · [Prüfung und Grenzen](docs/PRUEFUNG.md) · [Komponenten und Lizenzen](THIRD_PARTY.txt)

QR Studio erstellt statische QR-Codes für den Druck und den Bildschirm. Die komplette Anwendung einschließlich Beispielbild, QR-Generator, Leser und Symbolen steckt in [index.html](index.html). Öffne sie im Browser oder wähle auf der Seite **Offline-HTML**. Die heruntergeladene App enthält das Beispiel und keine persönlichen Eingaben. Sie funktioniert auch ohne Internet und ohne Konto.

<a href="https://godmodeai2025.github.io/qr-studio/"><img src="docs/QR-Studio.png" width="300" height="300" alt="Ein Papageitaucher als vollflächiger QR-Code mit dem Link zu QR Studio"></a>

Das [Beispielbild „Papageitaucher“](assets/papageitaucher.jpg) wurde eigens für QR Studio erzeugt. Es ist in der HTML-Datei enthalten und funktioniert offline. Den QR-Code oben erzeugt die App aus diesem Motiv. Unter **Bildausschnitt anpassen → Beispielbild nutzen** kannst du nach einem eigenen Upload zum Papageitaucher zurückkehren. [Herkunft des Motivs](docs/Motiv.md)

## Einen Code gestalten

1. Wähle **Link**, **Text**, **WLAN**, **Kontakt** oder **GiroCode**. Unter **Mehr** findest du **E-Mail**, **Telefon**, **SMS**, **WhatsApp**, **Standort** und **Termin**. Ersetze bei einem Link die Beispieladresse.
2. Wähle **Bild im Code** für ein vollflächiges Motiv, **Logo mittig** für ein kleines Bild oder **Klassisch** für eine Grafik ohne Bild. Ziehe ein Foto auf die Vorschau, füge es aus der Zwischenablage ein oder wähle eine lokale Datei. Mit dem Zuschnitt neben dem Bild kannst du zoomen, drehen und den sichtbaren Bereich verschieben. Die App zeichnet dein Foto nicht neu.
3. Öffne **Inhalt**, um die codierten Daten zu vergleichen. Bei „Lesbar“ konnte der separate Leser die Daten der digitalen Vorschau bytegenau zurücklesen. Wenn die automatische Anpassung den Bildanteil oder die Logogröße reduziert, steht der verwendete Wert unter dem Code.
4. Speichere den Code als PNG, SVG, PDF, JPG oder, bei Browserunterstützung, WebP. Scanne den Ausdruck vor der Verteilung mit deinen Zielgeräten. Bei schwacher Erkennung helfen weniger Bildanteil, mehr Platz und ein heller Hintergrund. Ein Code bleibt nach dem Verteilen unverändert. Änderungen am Inhalt erfordern einen neuen Code.

### Welche Einstellungen gibt es?

| Bereich | Möglichkeiten |
| --- | --- |
| Darstellung | Farbpaare, eigene Farben, transparente Ausgabe für helle Untergründe, runde oder eckige Suchmarken, Punkte, weiche oder eckige Module, Rahmen mit Text |
| Technik | Automatische oder feste Version 1–40, Masken 0–7, Fehlerkorrektur L/M/Q/H, Ziffern, alphanumerisch, UTF-8 mit oder ohne ECI, Rand von 4 bis 16 Modulen |
| Foto und Logo | PNG, JPEG, GIF, WebP und AVIF je nach Browser, bis 25 MB und 50 Megapixel. Verwendet wird ein Einzelbild. Foto-Codes nutzen kontrastreiche Modulmitten und feste Funktionsmuster. Logos verwenden Fehlerkorrektur H. |
| Download | 256 bis 4.096 Pixel Breite, abhängig von der Moduldichte. SVG enthält Vektormodule und bei Bedarf ein eingebettetes Rasterbild. Die PDF nutzt eine verlustfrei gespeicherte Rastergrafik, 20 bis 200 mm Breite. |
| Weitere Werkzeuge | QR-Code aus Bild oder Screenshot lesen, Projekte öffnen, Browser prüfen, Serienexport von bis zu 25 Links oder Textzeilen als ZIP mit nummerierten PNG- oder SVG-Dateien |
| Kontakt und Termin | vCard 3.0/4.0, MECARD, ganztägige oder zeitgebundene Termine als iCalendar. Uhrzeiten beziehen sich auf die lokale Zeitzone des Geräts. |

Die Zahl der Nutzzeichen hängt von Typ, Codierung, Version und Fehlerkorrektur ab. Ein größerer Druckrand ersetzt keine höhere Fehlerkorrektur. Die App meldet zu kleine Abmessungen oder ungeeignete Farben vor dem Export. Die [QR-Dokumentation von DENSO WAVE](https://www.qrcode.com/en/about/version.html) beschreibt Versionen und Kapazitäten.

## GiroCode für SEPA-Überweisungen

Ein GiroCode bereitet die Überweisungsdaten für die Banking-App vor. Es wird keine Zahlung ausgeführt. Gib Empfänger und IBAN ein. Betrag in Euro, Verwendungszweck oder RF-Referenz und weitere Angaben ergänzt du nach Bedarf. Beträge werden als Dezimalziffern mit zwei Nachkommastellen ausgegeben. Ein leerer Betrag bleibt offen.

Das Studio unterstützt die EPC-Datenformate 002 und 001, UTF-8, Fehlerkorrektur M und bis zu 331 Byte in maximal Version 13. Die BIC ist bei 001 sowie bei Beteiligung von Banken außerhalb des EWR erforderlich. Das Studio kann den Standort der zahlenden Bank nicht kennen. Prüfe deshalb selbst, ob du die BIC ergänzen musst. QR-Gestaltungen mit Foto oder Logo sind für GiroCodes deaktiviert. Details stehen in den [EPC-Leitlinien zur QR-gestützten Überweisung](https://www.europeanpaymentscouncil.eu/document-library/guidance-documents/quick-response-code-guidelines-enable-data-capture-initiation).

Die App prüft IBAN-Struktur und Prüfziffer, BIC-Syntax, Betragsgrenzen, Länge und die Prüfziffer der RF-Referenz lokal. Die hinterlegten Länder und IBAN-Muster orientieren sich am [EPC-Länderverzeichnis](https://www.europeanpaymentscouncil.eu/document-library/other/epc-list-sepa-scheme-countries) und dem [SWIFT IBAN Registry](https://www.swift.com/swift-resource/9606/download). Die Prüfung bestätigt weder Kontoinhaber noch Kontobestand, Erreichbarkeit, tatsächliche Bankzuordnung oder Akzeptanz in einer bestimmten App.

**Gib bei einer Rechnung die Zahlungsdaten auch in Klartext an.** Über **Drucken** erhältst du den Code mit den lesbaren Zahlungsangaben. Die Datei-Downloads enthalten den Code einzeln zum Einfügen in eigene Dokumente. Vergleiche die erkannten Angaben vor jeder Freigabe mit der Rechnung.

## WebMCP nutzen

Öffne **WebMCP** bei laufender App. Der Dialog nennt die in diesem Tab tatsächlich angemeldeten Werkzeuge. Für die Nutzung brauchst du einen kompatiblen Browser mit aktivierter Schnittstelle und einen Assistenten, der die Werkzeuge dieses Tabs verwenden darf. Die [Dokumentation zu WebMCP](https://developer.chrome.com/docs/ai/webmcp/updates) beschreibt die experimentelle Browser-API. Der manuelle Generator funktioniert unabhängig davon.

Du kannst etwa sagen „Erstelle mir einen Vorschlag für einen Foto-QR-Code mit dem Link https://example.org/.“ Prüfe den Vorschlag im Browser und entscheide dann über die Übernahme. Du speicherst den fertigen Code selbst.

| Werkzeug | Funktion |
| --- | --- |
| `qr_formate` | Verfügbare Feldnamen, Optionen und Pflichtangaben, optional für einen Typ |
| `qr_status` | Typ und Prüfstatus ohne Feldwerte oder Bild |
| `qr_pruefen` | Übergebene Felder auf Gültigkeit und QR-Kapazität prüfen |
| `qr_svg` | Klassische SVG für einen ausdrücklich übergebenen Text oder Link erzeugen |
| `qr_entwurf` | Einen Entwurf zur sichtbaren Bestätigung vorlegen. Nur „Übernehmen“ ersetzt den Entwurf dieses Typs. Die Fotooption verwendet das Beispielfoto. |

Ein Aufruf für `qr_entwurf` kann folgende Argumente verwenden.

```json
{"typ":"link","felder":{"url":"https://example.org/"},"stil":"photo"}
```

Die Werkzeuge lesen keine aktuellen Formularinhalte oder privaten Bilder aus. Daten, die du direkt an einen externen Assistenten sendest, unterliegen dessen Datenverarbeitung. Gib Passwörter und Bankdaten direkt im Studio ein.

## Vertraulichkeit

- Beim Laden von GitHub Pages entstehen die üblichen Verbindungsdaten. Für die Berechnung, Auswertung und Dateiausgabe werden keine externen Dienste aufgerufen. Links werden erst durch deine Auswahl geöffnet. Das Ziel eines selbst erzeugten Codes kann Internet benötigen.
- Eingaben bleiben bis zum Neuladen oder Zurücksetzen im Tab. Es gibt keine automatische Speicherung im Browser. **Projekt speichern** legt eine unverschlüsselte JSON-Datei mit den Daten des aktuellen Typs, der Gestaltung und gegebenenfalls einer Kopie des vollständigen eigenen Bildes ab. Diese Kopie kann mehr zeigen als der gewählte Ausschnitt.
- Jede Person mit dem QR-Code kann die codierten Daten lesen. Bewahre sensible Exporte, Projektdateien und Kopien in der Zwischenablage vertraulich auf. Ein Dateiimport ist kein Ersatz für die Kontrolle des dargestellten Inhalts.

## Lokal bauen und prüfen

Für den Offlinebetrieb genügt `index.html`. Der Quellstand enthält alle Bausteine für einen deterministischen Build mit Node.js. Die npm-Abhängigkeiten werden nur zur Entwicklung und für die Tests benötigt.

```sh
node tools/build.mjs
npm test
```

Der [Prüfbericht](docs/PRUEFUNG.md) beschreibt die Browserläufe und die unabhängige Kontrolle der exportierten Dateien. Die Herkunft und die Nutzungsbedingungen der eingebundenen Komponenten stehen in [THIRD_PARTY.txt](THIRD_PARTY.txt).
