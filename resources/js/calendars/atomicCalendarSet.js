/**
 * Day.js plugin: set the year, month and day of a non-Gregorian date in one step.
 *
 * @calidy/dayjs-calendarsystems applies a converted date with setFullYear(), then
 * setMonth(), then setDate(). When the current Gregorian day is 29-31, setMonth()
 * overflows into the next month (30 April → "30 February" → 2 March), so picking a
 * day or changing the month can land on the wrong date. Date#setFullYear(year, month, day)
 * sets all three at once and cannot overflow.
 *
 * Usage: dayjs.extend(atomicCalendarSet, { calendars: { hijri: calendarInstance } })
 */
export default function atomicCalendarSet(options, Dayjs) {
    const calendars = options?.calendars ?? {}
    const originalSet = Dayjs.prototype.$set

    Dayjs.prototype.$set = function (unit, value) {
        const calendar = this.$C && this.$C !== 'gregory' ? calendars[this.$C] : null

        // Day.js passes 'day' for .date(); the calendar plugin treats 'date' and 'day' alike.
        if (!calendar || !['date', 'day', 'month', 'year'].includes(unit)) {
            return originalSet.call(this, unit, value)
        }

        const year = unit === 'year' ? value : this.$y
        const month = unit === 'month' ? value : this.$M
        const day = unit === 'date' || unit === 'day' ? value : this.$D
        const gregorian = calendar.convertToGregorian(year, month, day)

        this.$d[this.$u ? 'setUTCFullYear' : 'setFullYear'](gregorian.year, gregorian.month, gregorian.day)
        this.init()

        return this.toCalendarSystem(this.$C)
    }
}
