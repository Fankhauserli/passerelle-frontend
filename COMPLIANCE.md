# Rechtliche und regulatorische Compliance — Passerelle 2027

Stand: 23. Dezember 2026 · Geltende Dokumentversion: `2026-12-23`

> **Hinweis:** Dieses Dokument ist eine technische und organisatorische
> Compliance-Übersicht für den Betrieb von Passerelle 2027. Es ist keine
> Rechtsberatung und ersetzt keine Prüfung durch eine qualifizierte
> Rechtsanwältin oder einen Datenschutzberater. Die mit **BETREIBER-AUFGABE**
> markierten Punkte können nicht durch Code erledigt werden und müssen vor
> einem produktiven EU-/EWR-Publikum durch die Betreiberin bzw. den Betreiber
> abgeschlossen werden.

## 1. Anwendbares Recht und Einordnung

| Rechtsgebiet                                                                | Anwendbarkeit                                                                                               | Umsetzung / Status                                                                                                                                |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schweizer revDSG (SR 235.1, seit 1.9.2023)                                  | Ja — Betreiber in der Schweiz, Daten von Personen in der Schweiz                                            | Datenschutzerklärung (Art. 19), Betroffenenrechte inkl. Export/Löschung, Sicherheitsmassnahmen, Auftragsbearbeiterliste, Meldeprozess             |
| Schweizer FMG Art. 45c + EDÖB-Cookie-Leitfaden (v1.1, 6.10.2025)            | Ja — Zugriff auf Endgeräte via Cookies/Web Storage/IndexedDB                                                | Nur technisch notwendige Cookies; vollständige Information in der Datenschutzerklärung; keine Analyse-/Marketing-Cookies; keine Tracker           |
| Schweizer UWG Art. 3 Abs. 1 lit. s                                          | Ja — elektronisches Angebot                                                                                 | Impressum mit Identität, Postadresse und E-Mail; klare Anbieterangaben                                                                            |
| EU DSGVO (VO 2016/679)                                                      | Soweit Personen in der EU/EWR betroffen sind; Angebot ist primär auf die Schweiz ausgerichtet               | Datenschutzerklärung mit Art. 13/14-Angaben, Art. 15–22-Rechte, Art. 32-Sicherheit, Art. 33/34-Prozess; Art. 8-Altersschwelle (16) berücksichtigt |
| EU-/CH-US Data Privacy Framework + EU-SCC / Schweizer Ergänzung             | Cloudflare als globaler CDN-/Sicherheitsanbieter                                                            | Cloudflare-DPA (Self-Serve, automatisch einbezogen) mit SCC/DPF; Dokumentation der Transfers                                                      |
| EU ePrivacy-Richtlinie Art. 5(3)                                            | Bei EU-Nutzern                                                                                              | Nur „strictly necessary“ Cookies (Login, OIDC-State); keine Einwilligung für nicht notwendige Technologien nötig, weil keine eingesetzt werden    |
| EU Accessibility Act (RL 2019/882, ab 28.6.2025) / EN 301 549 / WCAG 2.2 AA | Für in der EU angebotene Verbraucherdienste, soweit im Anwendungsbereich                                    | Barrierefreiheitserklärung, WCAG-2.2-AA-orientierte Umsetzung, automatisierte Kontraste/Touch/Fokus-Prüfungen                                     |
| Schweizer BehiG / geplante Revision (E-BehiG)                               | Heute v. a. öffentliche Hand; Revision für private Anbieter geplant (nicht vor ca. 2029 in Kraft)           | Freiwillige Barrierefreiheitserklärung und laufende Verbesserung                                                                                  |
| EU DSA (VO 2022/2065)                                                       | Nicht als Vermittlungsdienst ausgelegt: keine öffentliche Nutzerinhalteteilung, nur private Notizen/Skizzen | Keine öffentlichen Profile/Feeds; bei späterer öffentlicher UGC-Funktion neu prüfen                                                               |
| EU AI Act (VO 2024/1689)                                                    | Keine KI-Funktionen im Produkt; SM-2/Drills sind deterministisch                                            | Keine Profilierung/automatisierte Entscheidung; bei KI-Funktionen neu prüfen                                                                      |
| Schweizer/EU Konsumentenschutz & Fernabsatz                                 | Angebot ist unentgeltlich; keine Zahlungen/Abos                                                             | Nutzungsbedingungen mit zwingendem Konsumentenschutzvorbehalt, keine kostenpflichtige Bestellung                                                  |

## 2. Verantwortliche Stelle und Kontakte

- Betreiber: `Linus Fankhauser (Voyagera)`, `Zürich, Schweiz`
- Kontakt: `linus.fankhauser@proton.me`
- Konfigurierbar beim Build über `VITE_LEGAL_OPERATOR`, `VITE_LEGAL_ADDRESS`,
  `VITE_LEGAL_EMAIL`, `VITE_LEGAL_EU_REPRESENTATIVE` (Fallback in
  `frontend/src/lib/legal/config.ts`).
- **BETREIBER-AUFGABE:** vollständige Postadresse (kein Postfach) und, falls
  eine Gesellschaft/Juristische Person auftritt, vollständige Firma inkl.
  Rechtsform und UID im Impressum ergänzen. Die Angaben müssen mit der
  tatsächlichen Betreiberstruktur übereinstimmen.
- **BETREIBER-AUFGABE:** Wenn das Angebot aktiv auf Personen in der EU/EWR
  ausgerichtet wird (z. B. EU-Werbung, EU-Schulen), ist nach Art. 27 DSGVO
  eine schriftlich bestellte EU-Vertretung zu benennen und mit Kontaktangaben
  zu veröffentlichen (`VITE_LEGAL_EU_REPRESENTATIVE`). Die reine technische
  Erreichbarkeit aus der EU begründet nicht in jedem Fall eine Ausrichtung,
  sollte aber rechtlich geprüft werden.

## 3. Dateninventar / Verzeichnis der Bearbeitungstätigkeiten

| Tätigkeit                            | Betroffene Daten                                                                                                                                                                | Zweck                                         | Rechtsgrundlage                                                 | Empfänger / Ort                                           | Aufbewahrung                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------ |
| Konto & SSO                          | Zitadel-sub, E-Mail, Anzeigename, Rollen, Login-Zeitstempel                                                                                                                     | Anmeldung, Kontoverwaltung                    | Vertrag/Nutzungsverhältnis (Art. 31 revDSG; Art. 6(1)(b) DSGVO) | Zitadel selbstgehostet, Hetzner (FI/EU)                   | Bis Kontolöschung                                            |
| Sitzung & Login-Schutz               | Session-Token-Hash, User-Agent-Hash, OIDC-State, CSRF-Bindung, Ablaufzeiten                                                                                                     | Authentifizierung, Login-CSRF-Schutz          | Vertrag + berechtigtes Interesse Sicherheit                     | PostgreSQL/Valkey selbstgehostet                          | Session max. 14 Tage; OIDC-State 5 Min. + 1 Std. Bereinigung |
| Lernfortschritt & Inhalte            | Kapitelstatus, Lernziele, Notizen, Karteikarten, Review-Logs, Fehlerprotokoll, Lektüre, Wochenreviews, Probetestversuche, Podcast-Position, Lernrhythmus, Skizzen, Gamification | Bereitstellung der Lernfunktionen             | Vertrag/Nutzungsverhältnis                                      | PostgreSQL, SeaweedFS (verschlüsselt) auf Hetzner (FI/EU) | Bis Kontolöschung; Backups 7 Tage                            |
| Technische Sicherheit                | IP-Adresse, Request-ID, Zeitstempel, Fehler-/Rate-Limit-Daten                                                                                                                   | Angriffsabwehr, Ratenbegrenzung, Diagnose     | Berechtigtes Interesse (Art. 31 revDSG; Art. 6(1)(f) DSGVO)     | Hetzner, Cloudflare (Edge)                                | Kurzfristig / rotierende Logs                                |
| Geräte-Speicher                      | Theme, Schriftgrösse, Lernrhythmus, externe-Hilfsmittel-Checkliste, Offline-Kapitel, Skizzen, Cache-Owner-Marker                                                                | Komfort, Offline-Nutzung, Trennung von Konten | Vertrag / technisch notwendig                                   | Nur lokales Gerät                                         | Bis Cache-Löschung/Deinstallation                            |
| Flüchtiger Karteikarten-Skizzenblock | Zeichenstriche im Vollbild-Lernmodus                                                                                                                                            | Denkraum pro Karte                            | Technisch flüchtig, keine Speicherung                           | Nur RAM/Canvas                                            | Wird bei jedem Kartenwechsel geleert                         |

**Datenminimierung:** Es werden keine Geburtsdaten, Telefonnummern, Adressen,
Zahlungsdaten, Standortdaten oder Gesundheitsdaten erhoben. Es gibt keine
Werbe- oder Analyseprofile.

## 4. Cookies und Endgeräte-Speicherung

- **Essenziell:** `__Host-passerelle_session` (14 Tage, HttpOnly/Secure/
  SameSite=Lax) und `__Host-passerelle_oidc_state` (5 Minuten, HttpOnly/
  Secure/SameSite=Lax). In lokaler Entwicklung ohne Secure-Flag ohne
  `__Host-`-Präfix.
- **Web Storage/IndexedDB:** `passerelle-theme`, `passerelle.font_size`,
  `passerelle.study_prefs`, `passerelle-offline-owner`, Offline-Datenbank
  `passerelle-offline-v1` (Kapitel, Skizzen). Keine Übermittlung an Dritte.
- **Keine** Analyse-, Werbe-, Social-Media- oder Tracking-Cookies; keine
  externen Schriftarten, keine Werbenetzwerke, keine Pixel.
- **Cloudflare-NEL:** Cloudflare liefert netzwerkseitige `NEL`/`Report-To`-
  Header für Netzwerkfehler-Telemetrie. Dies ist keine Anwendungs-
  Personalisierung, wird aber in der Datenschutzerklärung unter Cloudflare
  als technische Verbindungsdaten transparent gemacht. Bei Bedarf kann NEL im
  Cloudflare-Dashboard deaktiviert werden.
- Da ausschliesslich technisch notwendige Speicherung stattfindet, ist nach
  Art. 45c FMG (Information) und Art. 5(3) ePrivacy (Einwilligungsausnahme)
  kein Consent-Banner erforderlich; die Datenschutzerklärung informiert
  vollständig und nennt die Opt-out-Möglichkeiten im Browser.

## 5. Betroffenenrechte und Prozesse

- **Auskunft/Portabilität:** `GET /api/me/export` (UI: Einstellungen →
  „Datenexport als JSON“) liefert Profil, Einwilligungen und alle
  nutzerbezogenen Lern-/Inhaltsdaten als JSON mit `Cache-Control: no-store`
  und `Content-Disposition: attachment`.
- **Löschung:** `DELETE /api/me` löscht das Nutzerkonto in einer Transaktion;
  alle nutzerbezogenen Tabellen hängen per `ON DELETE CASCADE` an `users`,
  Sitzungen werden mitgelöscht, das Session-Cookie wird geleert und die
  Zitadel-Abmelde-URL zurückgegeben. UI: Einstellungen → „Konto & Daten
  löschen“ mit Tipp-Bestätigung `LÖSCHEN`. Zitadel-Identitätskonten werden
  separat auf Anfrage an die Kontaktadresse gelöscht.
- **Berichtigung:** Anzeigename/E-Mail über Zitadel bzw. Kontaktadresse;
  thematische Einstellungen direkt in der App.
- **Widerspruch/Einschränkung:** Kontaktadresse; gesetzliche Ausnahmen
  vorbehalten.
- **Antwortfrist:** in der Regel innerhalb von 30 Tagen (Art. 25 Abs. 7
  revDSG; Art. 12 Abs. 3 DSGVO).
- **Beschwerde:** EDÖB (Schweiz) bzw. zuständige EU-/EWR-Aufsichtsbehörde.

## 6. Einwilligung, Alter und Nutzungsbedingungen

- Beim ersten Login wird die Bestätigung von Nutzungsbedingungen,
  Datenschutzerklärung und Alter (mindestens 16 Jahre oder Einwilligung der
  gesetzlichen Vertretung) verlangt. Die Bestätigung wird serverseitig in
  `user_consents` mit Schlüssel `terms_privacy_age`, Version `2026-12-23`
  und Zeitstempel gespeichert; API-Routen verlangen diese Einwilligung
  serverseitig (ausser `/api/me`, `/api/me/consent`, `/api/me/export`).
- Bei einer Änderung der Rechtsdokumente wird die Version in Backend
  (`LEGAL_CONSENT_VERSION`) und Frontend (`LEGAL_VERSION`) gemeinsam erhöht;
  bestehende Nutzer werden erneut zur Bestätigung aufgefordert.
- Die App richtet sich nicht wissentlich an Kinder unter 13 Jahren. Für
  Minderjährige ohne ausreichende Urteilsfähigkeit (Art. 16 ZGB) bzw. unter
  16 Jahren ist die Einwilligung der gesetzlichen Vertretung erforderlich; die
  Bestätigung deckt dies ab. Eine darüber hinausgehende Altersverifikation
  findet nicht statt (risikobasierter Ansatz).

## 7. Auftragsbearbeiter, Subunternehmer und internationale Transfers

| Anbieter                                        | Rolle                         | Standort / Transfer                 | Vertragswerk                                                                                                                              |
| ----------------------------------------------- | ----------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Hetzner Online GmbH                             | Hosting, Server, Backups      | Finnland (EU/EWR)                   | **BETREIBER-AUFGABE:** Hetzner-DPA/AVV im Kundenkonto abschliessen/archivieren                                                            |
| Cloudflare, Inc.                                | CDN, DNS, TLS, WAF/Bot-Schutz | Global/USA; EU/CH-US DPF und EU-SCC | Cloudflare Customer DPA (v6.4, 3.4.2026) ist in die Self-Serve-Bedingungen einbezogen; **BETREIBER-AUFGABE:** Version/Datum dokumentieren |
| Zitadel, OpenBao, OpenSearch, Valkey, SeaweedFS | Selbstgehostete Verarbeitung  | Finnland (EU/EWR)                   | Eigene Infrastruktur, keine Auftragsbearbeitung durch Dritte                                                                              |
| GitHub                                          | Quellcode, CI, Releases       | USA                                 | Keine Lern-/Kontodaten; nur Entwicklungsartefakte                                                                                         |
| SBFI/SMK oder Prüfungsstellen                   | Keine Datenübermittlung       | —                                   | Unabhängiges Angebot                                                                                                                      |

- Schweiz → EU/EWR: EU/EWR ist nach Anhang 1 der schweizerischen DSV als
  angemessene Rechtsordnung anerkannt.
- EU/EWR → Schweiz: EU-Angemessenheitsbeschluss für die Schweiz (zuletzt
  bestätigt im Rahmen der périodischen Überprüfung 2024).
- Cloudflare: EU-SCC mit Schweizer Ergänzung bzw. EU-/CH-US Data Privacy
  Framework gemäss DPA. Keine Übermittlung an Werbe- oder Analysedienste.
- **BETREIBER-AUFGABE:** Bei Hinzunahme weiterer Dienste (z. B. E-Mail-
  Versand, Zahlungen, Analytics, Crash-Reporting) vor Aktivierung DPA,
  Transfergrundlage, Datenschutzerklärung und dieses Verzeichnis aktualisieren.

## 8. Sicherheit und Datenschutz-Folgenabschätzung (DPIA)

- TLS 1.3 an Edge und Origin; HSTS, CSP, COOP/CORP, X-Frame-Options DENY,
  Permissions-Policy; sichere HttpOnly-/Secure-/SameSite-Cookies; CSRF-Schutz;
  Session-Rotation und Widerruf; OIDC-PKCE/State/Nonce-Bindung; Rollen- und
  Rechteprüfung.
- Medienspeicher: S3 nur privat im Cluster (ClusterIP, CiliumNetworkPolicy),
  kein öffentlicher S3-Zugriff, Auslieferung nur über authentifizierte
  Rust-Routen, Mediene verschlüsselt mit PSL2 v2 (XChaCha20-Poly1305,
  per-Chunk-AAD, kein Klartext-Fallback).
- Betrieb: gehärtete Container, read-only Root-Filesystems, Drop-All-
  Capabilities, Netzwerkrichtlinien, keine CPU-Limits, verschlüsselte
  Backups (7 Tage), Secrets in OpenBao/External Secrets.
- **Verzeichnis/DPIA:** Nach Art. 12 revDSG bzw. Art. 30 DSGVO besteht für natürliche Personen und Unternehmen unter 250 Mitarbeitenden eine Ausnahme, sofern keine umfangreiche Bearbeitung besonderer Daten oder hochriskantes Profiling erfolgt; wir führen das Verzeichnis dennoch als Good Practice.
- **DPIA-Einschätzung:** Keine systematische umfassende Bewertung
  persönlichkeitsrelevanter Aspekte, keine besonderen Kategorien nach
  Art. 5 revDSG/Art. 9 DSGVO, keine umfangreiche Überwachung, keine
  Profilierung mit rechtlicher Wirkung. Lernfortschritt und Skizzen sind
  jedoch personenbezogene Daten von Lernenden; die Risikoanalyse ist jährlich
  oder bei wesentlichen Änderungen zu wiederholen.
- **BETREIBER-AUFGABE:** Verzeichnis der Bearbeitungstätigkeiten (Art. 12
  revDSG / Art. 30 DSGVO) aus den Tabellen in Abschnitt 3 in der eigenen
  Dokumentation ablegen und aktuell halten; bei Bedarf Datenschutzberater
  nach Art. 10 revDSG benennen.

## 9. Datenschutzverletzungen (Breach Response)

1. Vorfall sofort eindämmen (Tokens/Sessions widerrufen, betroffene Secrets
   rotieren, Zugriffswege schliessen), Beweise sichern, Vorfall im internen
   Register erfassen (mindestens 2 Jahre aufbewahren).
2. Risikobewertung: Art der Daten (insbesondere Skizzen/Notizen/E-Mail),
   Anzahl Betroffener, Missbrauchsrisiko.
3. **Schweiz:** Bei voraussichtlich hohem Risiko für Persönlichkeit oder
   Grundrechte unverzüglich Meldung an den EDÖB mit Art, Folgen und
   Massnahmen (Art. 24 revDSG); betroffene Personen informieren, wenn dies
   zu ihrem Schutz erforderlich ist oder der EDÖB es verlangt. Kein
   gesetzliches 24-/72-Stunden-Formal, aber „so schnell wie möglich“.
4. **EU/EWR:** Bei Risiko Meldung an die zuständige Aufsichtsbehörde
   unverzüglich, möglichst innerhalb von 72 Stunden (Art. 33 DSGVO), und bei
   hohem Risiko Information der Betroffenen (Art. 34 DSGVO).
5. Nachbearbeitung dokumentieren, Tests ergänzen, Betreiber und ggf.
   Auftragsbearbeiter einbeziehen.

## 10. Barrierefreiheit

- Öffentliche Erklärung unter `/barrierefreiheit` (WCAG 2.2 AA / EN 301 549
  als Ziel, keine Zertifizierungsbehauptung).
- Automatisierte Prüfungen: Kontrast, Fokusfallen, Touch-Ziele ab 44 px,
  kein horizontaler Overflow, Tastaturbedienung, semantische Rollen;
  Fokus auf Faden- und Karteikarten-Vollbildansichten.
- **BETREIBER-AUFGABE:** Periodische manuelle Prüfung mit Screenreader
  (VoiceOver/TalkBack/NVDA) und Tastatur; Rückmeldungen über die
  Kontaktadresse dokumentieren und barrierefreie Alternativen anbieten.

## 11. Offene Betreiber-Aufgaben vor EU-/EWR-Erweiterung

- [ ] Vollständige Betreiberangaben (Firma/Rechtsform/UID, Postadresse) im
      Impressum setzen.
- [ ] EU-Vertreter nach Art. 27 DSGVO bestellen und veröffentlichen, falls
      EU/EWR aktiv beworben wird.
- [ ] Hetzner-DPA/AVV und Cloudflare-DPA-Version (v6.4, 3.4.2026) im
      Vertragsarchiv ablegen.
- [ ] Verzeichnis der Bearbeitungstätigkeiten und DPIA-Einschätzung
      jährlich überprüfen.
- [ ] Löschprozess für Zitadel-Identitätskonten organisatorisch festlegen
      (Nachweis und Frist).
- [ ] Bei neuen Drittanbietern oder KI-Funktionen vorab Datenschutz-,
      DSA- und AI-Act-Prüfung wiederholen.

## 12. Technische Nachweise im Repository

- Frontend: `src/lib/legal/config.ts`, `src/lib/components/LegalPage.svelte`,
  `src/lib/components/LegalConsentGate.svelte`,
  `src/routes/{datenschutz,nutzungsbedingungen,impressum,barrierefreiheit}`,
  `src/routes/einstellungen/+page.svelte` (Export/Löschung/Rechtslinks),
  `src/routes/+layout.svelte` (öffentliche Rechtsseiten), `src/lib/styles/legal.css`.
- Backend: `migrations/0005_legal_privacy.sql`,
  `src/http/auth_routes.rs` (`/api/me`, `/api/me/consent`, `/api/me/export`,
  `DELETE /api/me`), `src/auth/middleware.rs` (Consent-Gate),
  Regressionstests.
- Infra: TLS-1.3-Gateway, private S3-Isolation, PSL2-Medien, Backups,
  ExternalSecret-Mutabilitätsdokumentation.
