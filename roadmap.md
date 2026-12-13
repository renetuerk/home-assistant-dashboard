- [x] Stilauswahl unabhängig von der Home-Assistant-Verbindung ergänzen.
- [x] Raumknöpfe durch eine kompakte Auswahl ersetzen.
- [x] Anleitung aktualisieren und Auswahl im Browser prüfen (Demo; lokales Home Assistant hier nicht erreichbar).
- [x] Anwesenheit (Personen aus Home Assistant) anzeigen.
- [x] Stromkosten mit einstellbarem Strompreis unter „Energie“ anzeigen.
- [x] Shelly-BLE-Verwaltungsschalter aus Licht ausblenden und Cover statt zugehörigem Garagenschalter anzeigen (Tests und simulierte HA-Verbindung geprüft).
- [x] Kamerabilder regelmäßig über Home Assistant abrufen; RTSP-Grenzen dokumentiert (simulierte Bildabrufe geprüft; echte lokale Kameras hier nicht erreichbar).
- [x] Wettervorhersage-Kacheln aus Home Assistant ergänzen.
- [x] Hausverbrauch der letzten sieben abgeschlossenen Tage als Balkendiagramm ergänzen.
- [x] Berechnungen testen, Anzeige prüfen und Anleitung ergänzen (15 Tests; Demo, schmaler Bildschirm und simulierte HA-Verbindung geprüft; echtes lokales Home Assistant hier nicht erreichbar).

- [x] Rangliste einzelner Stromverbraucher über sieben abgeschlossene Tage ergänzen, Zählerauswahl und Kosten anzeigen.
- [x] Verbraucher mit den vorherigen sieben Tagen vergleichen (17 Tests, simulierte HA-Abfrage und schmale Anzeige geprüft; echte lokale Messwerte hier nicht erreichbar).
- [x] Verbrauchsberechnung testen, Anzeige prüfen und Anleitung aktualisieren (13 Tests; Demo, gespeicherte Zählerauswahl, simulierte Recorder-Abfrage und schmaler Bildschirm geprüft; echte lokale Messwerte nicht erreichbar).
- [x] Kamerascharfschaltung oben anzeigen und Statusquelle wählbar machen (9 Tests; gespeicherte Auswahl und Live-Wechsel mit simulierter HA-Verbindung geprüft; echte lokale Scharfschaltung hier nicht erreichbar).
- [x] Kameraanzeige oben auf Bewegungssensor umstellen (6 Tests; gespeicherte Auswahl, Bewegung/keine Bewegung und fehlende Werte mit simulierter HA-Verbindung geprüft; echter lokaler Sensor hier nicht erreichbar).
- [x] KI-Sensorauswahl, gespeicherte Auswahl und Zusammenfassung geprüft: Küchenfenster gefunden, Auswahl nach Neuladen erhalten; echte Gateway-Antwort mit simuliertem HA-Verlauf.
- [x] Sichere Laufzeit-Weitergabe für Docker vorbereitet und Grenzen der lokalen Einrichtung dokumentiert.
- [x] KI-Anleitung und Architekturhinweise vervollständigt; alle 61 Tests erfolgreich, schmale Anzeige ohne Überlauf, keine Browserfehler.
- [x] Dauerbetrieb pro Schalter/Steckdose auswählbar machen; Smart Coach, Energie-Coach, Zählung und Schaltkacheln entsprechend ausnehmen (Auswahl, Sperre und Speicherung im Demo-Browser geprüft; echtes lokales HA hier nicht erreichbar).
- [ ] KI auf dem lokalen Mac aktivieren und mit echten HA-Daten prüfen: blockiert durch fehlende sichere Übertragung des verwalteten KI-Schlüssels an die lokale Deployment-Umgebung; lokales HA hier nicht erreichbar.

## Backlog – wesentliche Weiterentwicklungen

### 1. Intelligenter Haus-Cockpit
- [ ] **Priorisierter Hausstatus:** Wetter, Anwesenheit, Heizung, Fenster/Türen, Alarm, Energie und relevante Geräte zu einem kompakten Gesamtstatus verdichten.
- [ ] **Kontextabhängige Startseite:** Je nach Situation nur die 3–5 wichtigsten Informationen prominent zeigen.
- [ ] **Sammelstatus mit Details:** Sammelstatus anklickbar machen und bis zu konkreten Abweichungen durch Drill-down führen.
- [ ] **Situationsbasierte Hinweise:** Nur relevante Hinweise anzeigen, z. B. Fenster offen bei aktiver Heizung oder PV-Überschuss.

### 2. Heizung & Raumklima
- [ ] **Intelligenter Heizungsmonitor:** Außen-/Raum-/Zieltemperatur, Betriebszustand und Fensterstatus zusammenführen.
- [ ] **Raumklima-Übersicht:** Temperatur, Luftfeuchte und ggf. Luftqualität je Raum mit klarer Komfortbewertung.
- [ ] **Heizungsoptimierung:** Historische Temperaturen und Heizbetrieb auswerten und verständliche Optimierungsvorschläge geben.
- [ ] **Abwesenheits-/Nachtkontext:** Heizungsdarstellung und Empfehlungen abhängig von Anwesenheit und Tageszeit priorisieren.

### 3. Energie & PV
- [ ] **Energiefluss in Echtzeit:** PV-Erzeugung, Hausverbrauch, Netzbezug/-einspeisung und ggf. Batterie einfach darstellen.
- [ ] **PV-Überschuss-Coach:** Geeignete Verbraucher bei Überschuss vorschlagen und manuell starten können.
- [ ] **Energie-Tagesbilanz:** Erzeugung, Verbrauch, Bezug, Einspeisung und Kosten/Ertrag verständlich zusammenfassen.
- [ ] **Verbrauchsauffälligkeiten:** Ungewöhnliche Verbräuche automatisch erkennen und auf betroffene Geräte eingrenzen.

### 4. Sicherheit & Zuhause
- [ ] **Zentraler Sicherheitsstatus:** Fenster/Türen, Bewegung, Kameras, Alarm und Anwesenheit in einem verständlichen Status bündeln.
- [ ] **Sicherheitsereignisse:** Relevante Ereignisse zeitlich nachvollziehbar darstellen, ohne das Dashboard zu überladen.
- [ ] **Sichere Aktionen:** Garage, Alarm oder Alles-aus mit klarer Bestätigung und verständlichem Ergebnis.
- [ ] **Abwesenheitsmodus:** Zentralen Status für Zuhause / Abwesend / Nacht aufbauen.

### 5. KI / Home Assistant Copilot
- [ ] **Lokale KI-Anbindung:** KI sicher mit dem lokalen Home Assistant verbinden und echte Sensordaten verarbeiten.
- [ ] **Haus-Assistent:** Fragen wie „Was ist gerade los?“, „Warum heizt das Wohnzimmer?“ oder „Wo verbrauchen wir gerade viel Strom?“ beantworten.
- [ ] **Erklärungen statt Rohdaten:** Zustände verständlich erklären und relevante Zusammenhänge nennen.
- [ ] **Aktionen nur nach Freigabe:** KI darf Aktionen vorbereiten, kritische Schaltungen aber nur nach explizitem Benutzerklick ausführen.
- [ ] **Proaktive Hinweise:** Wichtige Situationen selbst hervorheben, ohne Benachrichtigungsflut.

### 6. Verlauf & Automatisierung
- [ ] **Haus-Timeline:** Relevante Zustandsänderungen, Aktionen und Ereignisse chronologisch zusammenführen.
- [ ] **Historische Trends:** Heizung, Energie, Sicherheit und Klima über Tag/Woche/Monat vergleichen.
- [ ] **Automations-Assistent:** Bestehende Automationen verständlich erklären und Verbesserungspotenziale aufzeigen.
- [ ] **Regelvorschläge:** Wiederkehrende Muster erkennen und optionale Automationsvorschläge ableiten.

### 7. Bedienung & Alltag
- [ ] **Einheitliches Aktionsmodell:** Status, Detailansicht und Aktion über alle Gerätearten konsistent gestalten.
- [ ] **Favoriten / Schnellzugriffe:** Häufig benötigte Aktionen unabhängig vom Raum schnell erreichbar machen.
- [ ] **Adaptive Darstellung:** Dashboard abhängig von Tageszeit, Situation und verfügbarem Platz ruhig und übersichtlich halten.
- [ ] **Offline-/Verbindungsstatus:** Bei fehlender Home-Assistant-Verbindung klar zwischen letztem bekannten Zustand und Live-Daten unterscheiden.

### 8. Technik & Betrieb
- [ ] **Robuste HA-Verbindung:** Reconnect, Timeouts und Fehlerzustände sauber behandeln.
- [ ] **Konfigurationszentrum:** Entitäten, Räume, Sensoren und Aktoren zentral verwalten, ohne Codeänderungen.
- [ ] **Testabdeckung für echte HA-Szenarien:** Kritische Datenflüsse mit reproduzierbaren Mock-/Simulationsdaten absichern.
- [ ] **SBOM/CVE-Integration stabil halten:** Dashboard als überwachte Anwendung im bestehenden Security-/SBOM-Prozess berücksichtigen.
