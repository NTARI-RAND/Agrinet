// Types each thinking phrase at `rate` characters per second, pausing 500 ms
// between phrases. An inactive ticker clears its text and schedules nothing,
// so an idle chat runs no animation frames.
export function runTicker({
  active,
  messages,
  phraseIndex = 0,
  rate = 100,
  onText,
  requestFrame = (callback) => requestAnimationFrame(callback),
  cancelFrame = (id) => cancelAnimationFrame(id),
}) {
  let phrase = phraseIndex % messages.length;
  let frame = 0;
  onText('');
  if (!active) return { stop() {}, phraseIndex: () => phrase };

  let buffer = messages[phrase];
  let start = null;
  let lastLength = 0;

  const step = (time) => {
    if (start === null) start = time;
    const allowed = Math.floor(((time - start) / 1000) * rate);
    if (allowed !== lastLength) {
      const slice = buffer.slice(0, allowed);
      onText(slice);
      lastLength = slice.length;
    }

    if (lastLength >= buffer.length) {
      phrase = (phrase + 1) % messages.length;
      buffer = messages[phrase];
      start = time + 500;
      lastLength = 0;
    }

    frame = requestFrame(step);
  };

  frame = requestFrame(step);
  return {
    stop() { cancelFrame(frame); },
    phraseIndex: () => phrase,
  };
}
