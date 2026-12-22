import HijriCalendarSystem from '@calidy/dayjs-calendarsystems/calendarSystems/HijriCalendarSystem'

/**
 * Hijri calendar system that follows Umm al-Qura, the official calendar of Saudi Arabia.
 *
 * The bundled HijriCalendarSystem converts dates with the arithmetic (tabular) Islamic
 * calendar, which differs from Umm al-Qura by one or two days on about half of all days.
 * This class keeps its month names and API, but converts with the browser's built-in
 * `islamic-umalqura` calendar (Intl), so the picker shows the same dates as official documents.
 */
const DAY_MS = 86400000

const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
})

function hijriPartsAt(utcMilliseconds) {
    const parts = {}

    for (const part of formatter.formatToParts(new Date(utcMilliseconds))) {
        if (part.type === 'year' || part.type === 'month' || part.type === 'day') {
            parts[part.type] = parseInt(part.value, 10)
        }
    }

    return { year: parts.year, month: parts.month - 1, day: parts.day }
}

function compare(a, b) {
    return (a.year - b.year) || (a.month - b.month) || (a.day - b.day)
}

function tabularJulianDay(year, month, day) {
    return day + Math.ceil(29.5 * (month - 1)) + 354 * (year - 1) + Math.floor((3 + 11 * year) / 30) + 1948439.5 - 1
}

function gregorianToJulianDay(year, month, day) {
    const isLeap = year % 4 === 0 && !(year % 100 === 0 && year % 400 !== 0)

    return 1721424.5 + 365 * (year - 1) + Math.floor((year - 1) / 4) - Math.floor((year - 1) / 100)
        + Math.floor((year - 1) / 400) + Math.floor((367 * month - 362) / 12 + (month <= 2 ? 0 : (isLeap ? -1 : -2)) + day)
}

export default class UmmAlQuraCalendarSystem extends HijriCalendarSystem {
    convertFromGregorian(date) {
        const value = this.validateDate(date)

        return hijriPartsAt(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate(), 12))
    }

    /**
     * Gregorian midnight (UTC) of a Hijri date, as milliseconds. Month is 0-based.
     * Days or months outside the month roll over, as Day.js expects (e.g. day 30 of a 29-day month).
     */
    toUtcMilliseconds(year, month, day) {
        year += Math.floor(month / 12)
        month = ((month % 12) + 12) % 12

        // The arithmetic (tabular) calendar is never more than a few days away: start there and step.
        let time = (tabularJulianDay(year, month + 1, 1) - 2440587.5) * DAY_MS + 12 * 3600000
        const target = { year, month, day: 1 }

        for (let step = 0; step < 10; step++) {
            const difference = compare(hijriPartsAt(time), target)

            if (difference === 0) {
                break
            }

            time += difference > 0 ? -DAY_MS : DAY_MS
        }

        return time - 12 * 3600000 + (day - 1) * DAY_MS
    }

    convertToGregorian(year, month, day) {
        const date = new Date(this.toUtcMilliseconds(year, month, day))

        return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() }
    }

    convertToJulian(year, month, day, hour = 0, minute = 0, second = 0) {
        const { year: gYear, month: gMonth, day: gDay } = this.convertToGregorian(year, month, day)

        return gregorianToJulianDay(gYear, gMonth + 1, gDay) + Math.floor(second + 60 * (minute + 60 * hour) + 0.5) / 86400
    }

    daysInMonth(year, month) {
        return Math.round((this.toUtcMilliseconds(year, month + 1, 1) - this.toUtcMilliseconds(year, month, 1)) / DAY_MS)
    }

    isLeapYear(year = null) {
        return this.daysInMonth(year ?? this.$y, 11) === 30
    }
}
