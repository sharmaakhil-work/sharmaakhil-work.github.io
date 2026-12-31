// Booking backend for the portfolio, deployed as an Apps Script web app that runs as the owner.
//
// Functions ending in "_" are private: Google will not let a web page call them. The only
// ones a page can call are confirmBooking, which checks its own signed token, and checkSetup,
// which returns nothing.

var MAX_BODY = 10000;
var REASONS = {
  time: 'Request a time',
  role: 'Hire me for a role',
  project: 'Freelance or project work',
  other: 'Something else',
};

// ---------- Entry points ----------

function doGet(e) {
  var params = (e && e.parameter) || {};
  // Opening a confirm link only shows a page. Mail scanners open links.
  if (params.confirm) return confirmPage_(params.confirm);
  return json_(respond_(function () {
    if (params.action !== 'slots') throw fail_('invalid');
    return { minutes: CONFIG.MEETING_MINUTES, slots: publicSlots_() };
  }));
}

function doPost(e) {
  return json_(respond_(function () {
    var body = parseBody_(e);
    return withLock_(function () {
      if (body.action === 'contact') return once_(body, contact_);
      if (body.action === 'book') return once_(body, book_);
      throw fail_('invalid');
    });
  }));
}

// Called by the button on the confirm page.
function confirmBooking(token) {
  return respond_(function () {
    return withLock_(function () {
      return confirm_(token);
    });
  });
}

// Run this once in the Apps Script editor. It asks for the permissions the backend needs and
// logs what it can see. It sends nothing and creates no events.
function checkSetup() {
  secret_();
  var free = publicSlots_().filter(function (slot) { return slot.free; }).length;
  console.log('Calendar works: ' + free + ' free slots in the next ' + CONFIG.WINDOW_DAYS + ' days.');
  console.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
}

// ---------- Actions ----------

function contact_(body) {
  var visitor = visitor_(body);
  if (typeof body.reason !== 'string' || !REASONS.hasOwnProperty(body.reason)) throw fail_('invalid', 'reason');
  var message = text_(body.message, 4000);
  if (!message) throw fail_('invalid', 'message');
  var starts = body.reason === 'time' ? requestedSlots_(body.slots, 3) : [];

  if (starts.length) requireFree_(starts);
  checkLimit_('message', visitor.email);

  var links = [];
  var requestKey = null;
  if (starts.length) {
    var id = Utilities.getUuid().replace(/-/g, '');
    requestKey = 'req:' + id;
    saveRequest_(requestKey, { name: visitor.name, email: visitor.email, slots: starts });
    links = starts.map(function (start, index) {
      return {
        mine: formatTime_(start, CONFIG.TIME_ZONE),
        theirs: formatTime_(start, visitor.zone),
        url: webAppUrl_() + '?confirm=' + signToken_(id, index, start),
      };
    });
  }

  try {
    MailApp.sendEmail(contactEmail_(visitor, body.reason, message, links));
  } catch (error) {
    if (requestKey) properties_().deleteProperty(requestKey);
    console.error('Email failed: ' + error.message);
    throw fail_('send_failed');
  }
  countUse_('message', visitor.email);
  return {};
}

function book_(body) {
  var visitor = visitor_(body);
  var start = requestedSlots_([body.slot], 1)[0];

  requireFree_([start]);
  checkLimit_('booking', visitor.email);

  var event = createEvent_('mt' + Utilities.getUuid().replace(/-/g, ''), visitor, start);
  countUse_('booking', visitor.email);

  // The event exists now, so a failed notice must not turn into an error for the visitor.
  try {
    MailApp.sendEmail(bookedEmail_(visitor, start));
  } catch (error) {
    console.error('Booking notice failed: ' + error.message);
  }
  return { start: new Date(start).toISOString(), meetLink: event.meetLink };
}

function confirm_(token) {
  var request = readToken_(token);
  // The link carries the owner's decision, so the notice period no longer applies here.
  if (!isFree_(request.start, busyTimes_(request.start, slotEnd_(request.start)), CONFIG)) {
    throw fail_('slot_taken');
  }

  // The event ID comes from the request, so Calendar itself refuses a second event for it
  // even if this script dies before it can mark the request as used.
  var event = createEvent_('rq' + request.id, request, request.start);
  request.record.used = request.start;
  properties_().setProperty('req:' + request.id, JSON.stringify(request.record));
  return { meetLink: event.meetLink };
}

// ---------- Calendar ----------

// Free/busy returns only start and end times. Titles and attendees never reach this script.
// It follows the "Busy" or "Free" setting of each event, all-day events included.
function busyTimes_(from, to) {
  var result = Calendar.Freebusy.query({
    timeMin: new Date(from).toISOString(),
    timeMax: new Date(to).toISOString(),
    items: CONFIG.BUSY_CALENDARS.map(function (id) { return { id: id }; }),
  });
  var busy = [];
  Object.keys(result.calendars).forEach(function (id) {
    var calendar = result.calendars[id];
    // An unreadable calendar must not look like an empty one.
    if (calendar.errors && calendar.errors.length) throw new Error('Cannot read calendar ' + id);
    (calendar.busy || []).forEach(function (b) {
      busy.push({ start: Date.parse(b.start), end: Date.parse(b.end) });
    });
  });
  return busy;
}

// The list for the slot picker, cached briefly so page loads cannot use up the calendar quota.
function publicSlots_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('slots');
  if (cached) return JSON.parse(cached);

  var now = now_();
  var slots = listSlots_(now, busyTimes_(now, now + (CONFIG.WINDOW_DAYS + 1) * DAY_MS), CONFIG);
  cache.put('slots', JSON.stringify(slots), 30);
  return slots;
}

function requireFree_(starts) {
  var busy = busyTimes_(Math.min.apply(null, starts), slotEnd_(Math.max.apply(null, starts)));
  var taken = starts.filter(function (start) { return !isFree_(start, busy, CONFIG); });
  if (taken.length) {
    CacheService.getScriptCache().remove('slots');
    throw fail_('slot_taken');
  }
}

function createEvent_(id, visitor, start) {
  var event;
  try {
    event = Calendar.Events.insert({
      id: id,
      summary: visitor.name + ' and ' + CONFIG.OWNER_NAME,
      description: 'Booked from ' + CONFIG.SITE,
      start: { dateTime: new Date(start).toISOString() },
      end: { dateTime: new Date(slotEnd_(start)).toISOString() },
      attendees: [{ email: visitor.email, displayName: visitor.name }],
      conferenceData: {
        createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
    }, 'primary', { conferenceDataVersion: 1, sendUpdates: 'all' });
  } catch (error) {
    if (/already exists/i.test(error.message)) throw fail_('used');
    console.error('Calendar insert failed: ' + error.message);
    throw fail_('calendar_failed');
  }
  CacheService.getScriptCache().remove('slots');
  return { meetLink: event.hangoutLink || null };
}

function slotEnd_(start) {
  return start + CONFIG.MEETING_MINUTES * MINUTE_MS;
}

// ---------- Confirm links ----------

// Token: <request id>.<slot index>.<expiry>.<signature>. It expires when the slot starts.
function signToken_(id, index, expires) {
  var payload = [id, index, expires].join('.');
  return payload + '.' + signature_(payload);
}

function signature_(payload) {
  var bytes = Utilities.computeHmacSha256Signature(payload, secret_());
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function readToken_(token) {
  var match = /^([0-9a-f]{32})\.([0-2])\.(\d{13})\.([\w-]{43})$/.exec(typeof token === 'string' ? token : '');
  if (!match) throw fail_('bad_link');
  if (!sameText_(match[4], signature_([match[1], match[2], match[3]].join('.')))) throw fail_('bad_link');
  if (Number(match[3]) <= now_()) throw fail_('expired');

  var stored = properties_().getProperty('req:' + match[1]);
  if (!stored) throw fail_('expired');
  var record = JSON.parse(stored);
  if (record.used) throw fail_('used');
  return {
    id: match[1],
    record: record,
    name: record.name,
    email: record.email,
    start: record.slots[Number(match[2])],
  };
}

// Compares every character, so timing does not reveal how much of a guess was right.
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var difference = 0;
  for (var i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

// Keeps a request until its last slot has passed. The message itself is not stored.
function saveRequest_(key, record) {
  var store = properties_();
  var all = store.getProperties();
  Object.keys(all).forEach(function (name) {
    if (name.indexOf('req:') === 0 && Math.max.apply(null, JSON.parse(all[name]).slots) < now_()) {
      store.deleteProperty(name);
    }
  });
  store.setProperty(key, JSON.stringify(record));
}

// ---------- Input ----------

function parseBody_(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw || raw.length > MAX_BODY) throw fail_('invalid');
  var body;
  try {
    body = JSON.parse(raw);
  } catch (error) {
    throw fail_('invalid');
  }
  if (!body || typeof body !== 'object') throw fail_('invalid');
  // Honeypot: people never see this field. The site offers email instead, so a person whose
  // browser filled it in still gets through.
  if (body.fax) throw fail_('rejected');
  return body;
}

function visitor_(body) {
  var name = text_(body.name, 80);
  // The name goes into calendar invites, so it must not carry links to strangers.
  if (!name || /[\r\n<>@\/\\]|www\.|https?:/i.test(name)) throw fail_('invalid', 'name');
  var email = text_(body.email, 254).toLowerCase();
  if (!/^[^\s@,;:<>"'()\[\]\\]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) throw fail_('invalid', 'email');
  var zone = text_(body.timeZone, 64);
  if (!/^[A-Za-z]+(?:[\/_+-][A-Za-z0-9]+)*$/.test(zone)) zone = CONFIG.TIME_ZONE;
  return { name: name, email: email, zone: zone };
}

// Trimmed text, or '' when the value is missing, too long or not text.
function text_(value, max) {
  if (typeof value !== 'string') return '';
  // Drops control characters except tab and newline.
  var clean = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
  return clean.length <= max ? clean : '';
}

// Only times the picker could have offered are accepted.
function requestedSlots_(slots, max) {
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > max) throw fail_('invalid', 'slots');
  var grid = slotGrid_(now_(), CONFIG);
  var starts = slots.map(function (slot) {
    var start = typeof slot === 'string' ? Date.parse(slot) : NaN;
    if (isNaN(start)) throw fail_('invalid', 'slots');
    // A real slot that has slipped inside the notice period is gone, not malformed.
    if (grid.indexOf(start) === -1) throw fail_('slot_taken');
    return start;
  });
  return starts.filter(function (start, i) { return starts.indexOf(start) === i; }).sort();
}

// ---------- Limits and retries ----------

function usage_() {
  var today = Utilities.formatDate(new Date(now_()), CONFIG.TIME_ZONE, 'yyyy-MM-dd');
  var usage = JSON.parse(properties_().getProperty('usage') || '{}');
  return usage.day === today ? usage : { day: today, counts: {} };
}

function limitKeys_(kind, email) {
  // name+anything@ reaches the same inbox, so it shares one limit.
  return [kind, kind + ':' + signature_(email.replace(/\+[^@]*@/, '@')).slice(0, 12)];
}

function checkLimit_(kind, email) {
  var counts = usage_().counts;
  var keys = limitKeys_(kind, email);
  var total = kind === 'booking' ? CONFIG.BOOKINGS_PER_DAY : CONFIG.MESSAGES_PER_DAY;
  var each = kind === 'booking' ? CONFIG.BOOKINGS_PER_EMAIL_PER_DAY : CONFIG.MESSAGES_PER_EMAIL_PER_DAY;
  if ((counts[keys[0]] || 0) >= total || (counts[keys[1]] || 0) >= each) throw fail_('rate_limited');
}

function countUse_(kind, email) {
  var usage = usage_();
  limitKeys_(kind, email).forEach(function (key) {
    usage.counts[key] = (usage.counts[key] || 0) + 1;
  });
  properties_().setProperty('usage', JSON.stringify(usage));
}

// The site sends the same key when it retries, for example after a timeout. A request that
// already succeeded returns its first result instead of sending or booking again.
function once_(body, action) {
  if (typeof body.key !== 'string' || !/^[\w-]{16,64}$/.test(body.key)) throw fail_('invalid');
  var cache = CacheService.getScriptCache();
  var name = 'done:' + body.action + ':' + body.key;
  var done = cache.get(name);
  if (done) return JSON.parse(done);
  var result = action(body);
  cache.put(name, JSON.stringify(result), 6 * 60 * 60);
  return result;
}

function withLock_(action) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw fail_('server_error');
  try {
    return action();
  } finally {
    lock.releaseLock();
  }
}

// ---------- Emails ----------

function contactEmail_(visitor, reason, message, links) {
  var title = REASONS[reason];
  var html = '<p><b>' + escape_(visitor.name) + '</b> (' + escape_(visitor.email) + ')<br>' + escape_(title) + '</p>' +
    '<p style="white-space:pre-wrap">' + escape_(message) + '</p>';
  var text = visitor.name + ' (' + visitor.email + ')\n' + title + '\n\n' + message + '\n';

  if (links.length) {
    html += '<p>Open a time to confirm it. Nothing is booked until you press the button on the page.</p><ul>' +
      links.map(function (link) {
        return '<li><a href="' + escape_(link.url) + '">' + escape_(link.mine) + '</a><br>' +
          'For them: ' + escape_(link.theirs) + '</li>';
      }).join('') + '</ul>';
    text += '\nOpen a time to confirm it. Nothing is booked until you press the button on the page.\n' +
      links.map(function (link) {
        return '\n' + link.mine + '\nFor them: ' + link.theirs + '\n' + link.url + '\n';
      }).join('');
  }
  return {
    to: CONFIG.OWNER_EMAIL,
    replyTo: visitor.email,
    name: 'Portfolio',
    subject: title + ': ' + visitor.name,
    body: text,
    htmlBody: html,
  };
}

function bookedEmail_(visitor, start) {
  var when = formatTime_(start, CONFIG.TIME_ZONE);
  var text = visitor.name + ' (' + visitor.email + ') booked a call for ' + when + '. It is on your calendar.';
  return {
    to: CONFIG.OWNER_EMAIL,
    replyTo: visitor.email,
    name: 'Portfolio',
    subject: 'Call booked: ' + visitor.name + ', ' + when,
    body: text,
    htmlBody: '<p>' + escape_(text) + '</p>',
  };
}

function formatTime_(start, zone) {
  return Utilities.formatDate(new Date(start), zone, 'EEE d MMM yyyy, h:mm a') + ' (' + zone + ')';
}

function escape_(value) {
  return String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------- Confirm page ----------

var LINK_ERRORS = {
  bad_link: 'This link is not valid.',
  expired: 'This link has expired.',
  used: 'This request is already confirmed. Check your calendar.',
  slot_taken: 'You are busy at this time now, so nothing was booked. Try another link from the email, or reply to them.',
  calendar_failed: 'Google Calendar did not accept the event. Nothing was booked. Try again in a minute.',
  server_error: 'Something went wrong. Check your calendar before you try again.',
};

function confirmPage_(token) {
  var result = respond_(function () {
    return { request: readToken_(token) };
  });

  var body;
  if (!result.ok) {
    body = '<h1>Nothing to confirm</h1><p>' + escape_(LINK_ERRORS[result.error] || LINK_ERRORS.server_error) + '</p>';
  } else {
    var request = result.request;
    // readToken_ accepted the token, so it holds only letters, digits, ".", "_" and "-".
    body = '<h1>Confirm this call?</h1>' +
      '<p><b>' + escape_(formatTime_(request.start, CONFIG.TIME_ZONE)) + '</b><br>' +
      escape_(request.name) + ' (' + escape_(request.email) + ')</p>' +
      '<button id="go">Confirm and send the invite</button><p id="status" role="status"></p>' +
      '<script>' +
      'var errors=' + JSON.stringify(LINK_ERRORS) + ',go=document.getElementById("go"),status_=document.getElementById("status");' +
      'function show(r){' +
      'if(r.ok){go.remove();status_.textContent="Booked. The invite is on its way to them.";' +
      'if(r.meetLink){var a=document.createElement("a");a.href=r.meetLink;a.target="_blank";a.textContent=r.meetLink;' +
      'status_.append(document.createElement("br"),a);}}' +
      'else{status_.textContent=errors[r.error]||errors.server_error;' +
      'if(r.error==="calendar_failed")go.disabled=false;}}' +
      'go.onclick=function(){go.disabled=true;status_.textContent="Booking...";' +
      'google.script.run.withSuccessHandler(show).withFailureHandler(function(){show({error:"server_error"})})' +
      '.confirmBooking("' + token + '");};' +
      '</script>';
  }
  return HtmlService.createHtmlOutput(
    '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1.25rem;color:#18181b}' +
    'h1{font-size:1.5rem}button{font:inherit;font-weight:500;padding:.75rem 1.25rem;border:0;border-radius:10px;' +
    'background:#c2410c;color:#fff7ed;cursor:pointer}button:disabled{opacity:.5}p{overflow-wrap:anywhere}</style>' + body
  ).setTitle('Confirm a call').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// ---------- Plumbing ----------

function now_() {
  return Date.now();
}

function properties_() {
  return PropertiesService.getScriptProperties();
}

// Signs confirm links. Created on first use and never leaves the script's own storage.
function secret_() {
  var secret = properties_().getProperty('SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    properties_().setProperty('SECRET', secret);
  }
  return secret;
}

function webAppUrl_() {
  return ScriptApp.getService().getUrl();
}

// An error the site knows how to explain. `field` names the input at fault.
function fail_(code, field) {
  var error = new Error(code);
  error.code = code;
  error.field = field;
  return error;
}

function respond_(action) {
  try {
    return Object.assign({ ok: true }, action());
  } catch (error) {
    if (!error.code || typeof error.code !== 'string') {
      console.error(error.stack || String(error));
      return { ok: false, error: 'server_error' };
    }
    return { ok: false, error: error.code, field: error.field };
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
