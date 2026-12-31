// Settings for the booking backend. After changing anything here, deploy a new version
// (see "Update the backend" in the README).
var CONFIG = {
  OWNER_NAME: 'Akhil Sharma',
  OWNER_EMAIL: 'sharmaakhil.work@gmail.com',
  SITE: 'sharmaakhil-work.github.io',

  // Bookable hours, in the owner's time. India has no daylight saving, so a fixed offset
  // is exact. Moving to a zone that has it means changing slotGrid_ in Slots.js too.
  TIME_ZONE: 'Asia/Kolkata',
  UTC_OFFSET_MINUTES: 330,
  WORK_DAYS: [1, 2, 3, 4, 5], // 0 is Sunday
  DAY_START_MINUTES: 10 * 60,
  DAY_END_MINUTES: 19 * 60,

  MEETING_MINUTES: 30,
  WINDOW_DAYS: 14,
  NOTICE_HOURS: 12,

  // Calendars that make a time busy. Add other calendar IDs of yours here if you need them.
  BUSY_CALENDARS: ['primary'],

  // Apps Script does not reveal a visitor's IP address, so limits count per email address
  // and in total. The totals also cap how much a flood of made-up addresses can do.
  MESSAGES_PER_EMAIL_PER_DAY: 3,
  MESSAGES_PER_DAY: 30,
  BOOKINGS_PER_EMAIL_PER_DAY: 2,
  BOOKINGS_PER_DAY: 8,
};
