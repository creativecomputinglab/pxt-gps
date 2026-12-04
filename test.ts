grovegps.init(SerialPin.C17, SerialPin.C16)
grovegps.setTimeZone(1)

grovegps.onPosition(function () {
    basic.setLedColor(0x00ff00)
})

input.onButtonPressed(Button.A, function () {
    if (grovegps.hasFix()) {
        basic.showString("" + Math.round(grovegps.latitude() * 10000) / 10000)
        basic.showString("" + Math.round(grovegps.longitude() * 10000) / 10000)
    } else {
        basic.showString("Sat " + grovegps.satellites())
    }
})

input.onButtonPressed(Button.B, function () {
    basic.showString("" + grovegps.time(GpsZeit.Stunde) + ":" + grovegps.time(GpsZeit.Minute))
})
