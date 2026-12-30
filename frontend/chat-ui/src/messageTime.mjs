/**
 * Formats when a chat message was sent.
 *
 * Messages from the server carry ISO strings, while messages created by the
 * composer carry epoch milliseconds. Both are accepted. The visible text is
 * kept short: only the time for today, the day added for other dates and the
 * year added for other years. The label always gives the full date for
 * assistive technology.
 *
 * @param {string|number|Date|undefined|null} timestamp
 * @param {{now?: Date, locale?: string|string[], timeZone?: string}} [options]
 *   `locale` and `timeZone` default to the reader's own settings.
 * @returns {{dateTime: string, text: string, label: string}|null}
 *   `null` when the message has no usable timestamp.
 */
export function formatMessageTime(timestamp, { now = new Date(), locale, timeZone } = {}) {
  if (typeof timestamp !== 'string' && typeof timestamp !== 'number' && !(timestamp instanceof Date)) return null;
  if (timestamp === '') return null;
  const sent = new Date(timestamp);
  if (Number.isNaN(sent.getTime())) return null;

  // Compare calendar days in the reader's zone; a UTC comparison would put
  // late-evening messages on the wrong day.
  const day = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const sameDay = day.format(sent) === day.format(now);
  const sameYear = sent.toLocaleString('en-US', { timeZone, year: 'numeric' })
    === now.toLocaleString('en-US', { timeZone, year: 'numeric' });

  const visible = { timeZone, hour: 'numeric', minute: '2-digit' };
  if (!sameDay) Object.assign(visible, { month: 'short', day: 'numeric' });
  if (!sameYear) visible.year = 'numeric';

  return {
    dateTime: sent.toISOString(),
    text: new Intl.DateTimeFormat(locale, visible).format(sent),
    label: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'full', timeStyle: 'short' }).format(sent),
  };
}
