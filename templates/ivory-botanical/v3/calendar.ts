type CalendarEvent = { title: string; start: string; end?: string; location: string };
const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function calendarLinks(event: CalendarEvent) {
  const end = event.end ?? new Date(Date.parse(event.start) + 3600000).toISOString();
  const dates = `${stamp(event.start)}/${stamp(end)}`;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kshanam//Invitation//EN", "BEGIN:VEVENT",
    `UID:${stamp(event.start)}-${encodeURIComponent(event.title)}@kshanam`, `DTSTAMP:${stamp(event.start)}`,
    `DTSTART:${stamp(event.start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${escape(event.title)}`, `LOCATION:${escape(event.location)}`,
    "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const download = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
  return [
    { name: "Google Calendar", href: `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: event.title, dates, location: event.location })}` },
    { name: "Office 365 / Outlook", href: `https://outlook.live.com/calendar/0/deeplink/compose?${new URLSearchParams({ subject: event.title, startdt: event.start, enddt: end, location: event.location })}` },
    { name: "Yahoo Calendar", href: `https://calendar.yahoo.com/?${new URLSearchParams({ v: "60", title: event.title, st: stamp(event.start), et: stamp(end), in_loc: event.location })}` },
    { name: "Apple Calendar", href: download }, { name: "Other (.ics file)", href: download },
  ];
}
