(function (root, factory) {
    const deliveryDates = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = deliveryDates;
    } else {
        root.EliteDeliveryDates = deliveryDates;
    }
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
    const timezone = 'Africa/Johannesburg';
    const fixedHolidays = [
        [1, 1, "New Year's Day"],
        [3, 21, 'Human Rights Day'],
        [5, 1, "Workers' Day"],
        [4, 27, 'Freedom Day'],
        [6, 16, 'Youth Day'],
        [8, 9, "National Women's Day"],
        [9, 24, 'Heritage Day'],
        [12, 16, 'Day of Reconciliation'],
        [12, 25, 'Christmas Day'],
        [12, 26, 'Day of Goodwill']
    ];

    function dateString(year, month, day) {
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    function toSouthAfricanDate(date) {
        const parts = new Intl.DateTimeFormat('en', {
            timeZone: timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(date);
        const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
        return `${values.year}-${values.month}-${values.day}`;
    }

    function getSouthAfricanDate(now = new Date()) {
        return toSouthAfricanDate(now);
    }

    function getMinimumDeliveryDate(now = new Date()) {
        return getSouthAfricanDate(new Date(now.getTime() + 96 * 60 * 60 * 1000));
    }

    function getEasterSunday(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(Date.UTC(year, month - 1, day));
    }

    function getPublicHolidayNames(year) {
        const holidays = new Map();
        for (const [month, day, name] of fixedHolidays) {
            const date = dateString(year, month, day);
            holidays.set(date, name);
            const weekday = new Date(`${date}T00:00:00.000Z`).getUTCDay();
            if (weekday === 0) {
                const monday = new Date(`${date}T00:00:00.000Z`);
                monday.setUTCDate(monday.getUTCDate() + 1);
                holidays.set(dateString(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate()), `${name} (observed)`);
            }
        }

        const easterSunday = getEasterSunday(year);
        const goodFriday = new Date(easterSunday);
        goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
        holidays.set(dateString(year, goodFriday.getUTCMonth() + 1, goodFriday.getUTCDate()), 'Good Friday');
        const familyDay = new Date(easterSunday);
        familyDay.setUTCDate(familyDay.getUTCDate() + 1);
        holidays.set(dateString(year, familyDay.getUTCMonth() + 1, familyDay.getUTCDate()), 'Family Day');
        return holidays;
    }

    function getUnavailableReason(value, now = new Date()) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return 'Choose a valid date.';
        }
        const date = new Date(`${value}T00:00:00.000Z`);
        if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
            return 'Choose a valid date.';
        }
        if (value < getMinimumDeliveryDate(now)) {
            return 'At least 96 hours’ notice is required.';
        }
        const publicHoliday = getPublicHolidayNames(date.getUTCFullYear()).get(value);
        if (publicHoliday) return publicHoliday;
        const weekday = date.getUTCDay();
        if (weekday === 0 || weekday === 6) {
            return 'Delivery is unavailable on weekends.';
        }
        return '';
    }

    return {
        getSouthAfricanDate,
        getMinimumDeliveryDate,
        getPublicHolidayNames,
        getUnavailableReason
    };
}));
