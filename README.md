# Grove-GPS für den Calliope mini

MakeCode-Erweiterung für das [Grove-GPS-Modul von Seeed Studio](https://wiki.seeedstudio.com/Grove-GPS/)
(SIM28 bzw. Air530). Liest die NMEA-Sätze GGA und RMC (9600 Baud).

## Anschluss

Grove-GPS am **Grove-Anschluss A1** (rechts) des Calliope mini einstecken.
Im Block „GPS starten“ sind TX = C17 und RX = C16 voreingestellt.
Kommen keine Daten an, TX und RX im Block vertauschen.

## Blöcke

* GPS starten (TX/RX)
* wenn GPS-Position empfangen
* GPS hat Empfang
* Breitengrad, Längengrad, Höhe (m)
* Anzahl Satelliten, Geschwindigkeit (km/h), Richtung (Grad)
* Entfernung (m) zu einem Punkt
* Uhrzeit, Datum, Zeitzone setzen
* (mehr) letzte NMEA-Zeile, Genauigkeit (HDOP)

## Beispiel

```blocks
grovegps.init(SerialPin.C17, SerialPin.C16)
input.onButtonPressed(Button.A, function () {
    if (grovegps.hasFix()) {
        basic.showNumber(grovegps.satellites())
    }
})
```

## Hinweise

* Nach „GPS starten“ läuft die serielle Schnittstelle über das GPS, nicht mehr über USB.
* Der erste Empfang kann draussen 1 bis 2 Minuten dauern. In Innenräumen gibt es oft keinen Empfang.
* Uhrzeit und Datum kommen in UTC. Mit „Zeitzone setzen“ wird nur die Stunde angepasst.

## Lizenz

MIT

#### Metadaten (für Suche, Rendering)

* for PXT/calliopemini
