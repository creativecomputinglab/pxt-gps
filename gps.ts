/**
 * Grove-GPS (Seeed Studio, SIM28 / Air530) für den Calliope mini
 * Liest NMEA-Sätze (GGA und RMC) über UART mit 9600 Baud.
 */

enum GpsZeit {
    //% block="Stunde"
    Stunde,
    //% block="Minute"
    Minute,
    //% block="Sekunde"
    Sekunde
}

enum GpsDatum {
    //% block="Tag"
    Tag,
    //% block="Monat"
    Monat,
    //% block="Jahr"
    Jahr
}

//% color="#2E8B57" weight=90 icon="" block="GPS"
namespace grovegps {
    let _lat = 0
    let _lon = 0
    let _alt = 0
    let _sats = 0
    let _hdop = 0
    let _fix = false
    let _speedKmh = 0
    let _course = 0
    let _hour = 0
    let _minute = 0
    let _second = 0
    let _day = 0
    let _month = 0
    let _year = 0
    let _tzOffset = 0
    let _started = false
    let _lastLine = ""
    let _fixHandler: () => void = null

    /**
     * Startet die Verbindung zum Grove-GPS.
     * Standard: Grove-Anschluss A1 (C17 = TX, C16 = RX).
     * Achtung: Danach geht die serielle Ausgabe nicht mehr über USB.
     */
    //% block="GPS starten|TX %tx|RX %rx"
    //% tx.defl=SerialPin.C17 rx.defl=SerialPin.C16
    //% weight=100
    export function init(tx: SerialPin, rx: SerialPin): void {
        serial.setRxBufferSize(128)
        serial.redirect(tx, rx, BaudRate.BaudRate9600)
        if (!_started) {
            _started = true
            serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
                handleLine(serial.readUntil(serial.delimiters(Delimiters.NewLine)))
            })
        }
    }

    /**
     * Wird jedes Mal ausgeführt, wenn eine gültige Position empfangen wurde (ca. 1x pro Sekunde).
     */
    //% block="wenn GPS-Position empfangen"
    //% weight=95
    export function onPosition(handler: () => void): void {
        _fixHandler = handler
    }

    /**
     * true, wenn das GPS eine gültige Position hat.
     */
    //% block="GPS hat Empfang"
    //% weight=90
    export function hasFix(): boolean {
        return _fix
    }

    /**
     * Breitengrad in Dezimalgrad (Norden positiv).
     */
    //% block="Breitengrad"
    //% weight=85
    export function latitude(): number {
        return _lat
    }

    /**
     * Längengrad in Dezimalgrad (Osten positiv).
     */
    //% block="Längengrad"
    //% weight=84
    export function longitude(): number {
        return _lon
    }

    /**
     * Höhe über Meer in Metern.
     */
    //% block="Höhe (m)"
    //% weight=83
    export function altitude(): number {
        return _alt
    }

    /**
     * Anzahl der verwendeten Satelliten.
     */
    //% block="Anzahl Satelliten"
    //% weight=82
    export function satellites(): number {
        return _sats
    }

    /**
     * Geschwindigkeit über Grund in km/h.
     */
    //% block="Geschwindigkeit (km/h)"
    //% weight=81
    export function speed(): number {
        return _speedKmh
    }

    /**
     * Bewegungsrichtung in Grad (0 = Norden, 90 = Osten).
     */
    //% block="Richtung (Grad)"
    //% weight=80
    export function course(): number {
        return _course
    }

    /**
     * Entfernung in Metern von der aktuellen Position zu einem Punkt.
     */
    //% block="Entfernung (m) zu Breite %lat Länge %lon"
    //% weight=75
    export function distanceTo(lat: number, lon: number): number {
        const R = 6371000
        const toRad = Math.PI / 180
        const dLat = (lat - _lat) * toRad
        const dLon = (lon - _lon) * toRad
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(_lat * toRad) * Math.cos(lat * toRad) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2)
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
        return Math.round(R * c)
    }

    /**
     * Uhrzeit vom GPS (UTC plus eingestellte Zeitzone).
     */
    //% block="Uhrzeit %teil"
    //% weight=70
    export function time(teil: GpsZeit): number {
        if (teil == GpsZeit.Stunde) return (_hour + _tzOffset + 24) % 24
        if (teil == GpsZeit.Minute) return _minute
        return _second
    }

    /**
     * Datum vom GPS (UTC).
     */
    //% block="Datum %teil"
    //% weight=69
    export function date(teil: GpsDatum): number {
        if (teil == GpsDatum.Tag) return _day
        if (teil == GpsDatum.Monat) return _month
        return _year
    }

    /**
     * Zeitzone in Stunden relativ zu UTC (Schweiz: 1 im Winter, 2 im Sommer).
     */
    //% block="Zeitzone auf UTC + %stunden setzen"
    //% stunden.defl=1
    //% weight=65
    export function setTimeZone(stunden: number): void {
        _tzOffset = stunden
    }

    /**
     * Letzte empfangene NMEA-Zeile (zur Fehlersuche).
     */
    //% block="letzte NMEA-Zeile"
    //% advanced=true
    export function lastSentence(): string {
        return _lastLine
    }

    /**
     * Genauigkeitswert HDOP (kleiner = genauer, unter 2 ist gut).
     */
    //% block="Genauigkeit (HDOP)"
    //% advanced=true
    export function hdop(): number {
        return _hdop
    }

    // ---------- intern ----------

    function hexValue(c: string): number {
        const hex = "0123456789ABCDEF"
        return hex.indexOf(c.toUpperCase())
    }

    function checksumOk(line: string, star: number): boolean {
        if (star < 1 || star + 2 >= line.length + 1) return false
        let cs = 0
        for (let i = 1; i < star; i++) {
            cs = cs ^ line.charCodeAt(i)
        }
        const h = hexValue(line.charAt(star + 1))
        const l = hexValue(line.charAt(star + 2))
        if (h < 0 || l < 0) return false
        return cs == h * 16 + l
    }

    function toDecimal(value: string, hemi: string): number {
        if (value.length == 0) return 0
        const v = parseFloat(value)
        const deg = Math.floor(v / 100)
        const min = v - deg * 100
        let d = deg + min / 60
        if (hemi == "S" || hemi == "W") d = -d
        return d
    }

    function parseTime(t: string): void {
        if (t.length < 6) return
        _hour = parseInt(t.substr(0, 2))
        _minute = parseInt(t.substr(2, 2))
        _second = parseInt(t.substr(4, 2))
    }

    function handleLine(raw: string): void {
        const start = raw.indexOf("$")
        if (start < 0) return
        let line = raw.substr(start)
        if (line.charAt(line.length - 1) == "\r") line = line.substr(0, line.length - 1)
        const star = line.indexOf("*")
        if (star < 0 || line.length < star + 3) return
        if (!checksumOk(line, star)) return
        _lastLine = line

        const f = line.substr(1, star - 1).split(",")
        if (f.length < 1 || f[0].length < 5) return
        const type = f[0].substr(f[0].length - 3, 3)

        if (type == "GGA" && f.length >= 10) {
            parseTime(f[1])
            const quality = f[6].length > 0 ? parseInt(f[6]) : 0
            _sats = f[7].length > 0 ? parseInt(f[7]) : 0
            _hdop = f[8].length > 0 ? parseFloat(f[8]) : 0
            _fix = quality > 0
            if (_fix) {
                _lat = toDecimal(f[2], f[3])
                _lon = toDecimal(f[4], f[5])
                _alt = f[9].length > 0 ? parseFloat(f[9]) : 0
                if (_fixHandler) _fixHandler()
            }
        } else if (type == "RMC" && f.length >= 10) {
            parseTime(f[1])
            if (f[2] == "A") {
                _speedKmh = f[7].length > 0 ? Math.round(parseFloat(f[7]) * 1.852 * 10) / 10 : 0
                _course = f[8].length > 0 ? parseFloat(f[8]) : 0
            }
            if (f[9].length >= 6) {
                _day = parseInt(f[9].substr(0, 2))
                _month = parseInt(f[9].substr(2, 2))
                _year = 2000 + parseInt(f[9].substr(4, 2))
            }
        }
    }
}
