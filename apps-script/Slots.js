// Slot rules. Plain functions with no Google services, so tests can run them directly.
// Times are epoch milliseconds. `busy` is a list of { start, end }.

var MINUTE_MS = 60 * 1000;
var DAY_MS = 24 * 60 * MINUTE_MS;

// Every start time inside working hours that respects the notice period and the window.
function slotGrid_(now, config) {
  var offset = config.UTC_OFFSET_MINUTES * MINUTE_MS;
  var length = config.MEETING_MINUTES * MINUTE_MS;
  var earliest = now + config.NOTICE_HOURS * 60 * MINUTE_MS;
  var latest = now + config.WINDOW_DAYS * DAY_MS;
  // Midnight today in the owner's zone, expressed as if that zone were UTC.
  var today = Math.floor((now + offset) / DAY_MS) * DAY_MS;
  var starts = [];

  for (var day = 0; day <= config.WINDOW_DAYS; day++) {
    var midnight = today + day * DAY_MS;
    if (config.WORK_DAYS.indexOf(new Date(midnight).getUTCDay()) === -1) continue;

    var closing = midnight + config.DAY_END_MINUTES * MINUTE_MS - offset;
    var start = midnight + config.DAY_START_MINUTES * MINUTE_MS - offset;
    for (; start + length <= closing; start += length) {
      if (start >= earliest && start <= latest) starts.push(start);
    }
  }
  return starts;
}

// True when nothing busy overlaps the slot. Events that only touch its edges are fine.
function isFree_(start, busy, config) {
  var end = start + config.MEETING_MINUTES * MINUTE_MS;
  return !busy.some(function (b) {
    return b.start < end && b.end > start;
  });
}

function listSlots_(now, busy, config) {
  return slotGrid_(now, config).map(function (start) {
    return { start: new Date(start).toISOString(), free: isFree_(start, busy, config) };
  });
}
