import { addDays, type Day } from './dates.ts';

/** A calendar file for the last day the tribunal can receive a challenge, with a warning two weeks before. */
export function reminder(lastDay: Day, now: Date): string {
  const plain = (day: Day) => day.replaceAll('-', '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rent Rise Check//EN',
    'BEGIN:VEVENT',
    'UID:' + plain(lastDay) + '-' + now.getTime() + '@rent-rise-check',
    'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART;VALUE=DATE:' + plain(lastDay),
    'DTEND;VALUE=DATE:' + plain(addDays(lastDay, 1)),
    'SUMMARY:Last day for the tribunal to receive my rent challenge',
    'URL:https://www.gov.uk/guidance/apply-for-an-open-market-rent-determination',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Two weeks left to challenge the rent', 'TRIGGER:-P14D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
