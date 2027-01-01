import React, { useEffect, useRef, useState } from 'react';
import { runTicker } from '../thinkingTicker.mjs';

const MESSAGES = [
  'Preparing crop insights…',
  'Mapping soil data for accuracy…',
  'Forecasting weather windows…',
  'Rotating strategies for resilience…',
];

const RATE = 100; // characters per second

export default function ThinkingTicker({ active }) {
  const [display, setDisplay] = useState('');
  // The next phrase to show, kept across activations.
  const phraseRef = useRef(0);

  useEffect(() => {
    const ticker = runTicker({
      active,
      messages: MESSAGES,
      phraseIndex: phraseRef.current,
      rate: RATE,
      onText: setDisplay,
    });
    return () => {
      ticker.stop();
      phraseRef.current = ticker.phraseIndex();
    };
  }, [active]);

  if (!active || !display) return null;

  return (
    <div className="thinking-indicator" role="status" aria-live="polite">
      <svg viewBox="0 0 24 24">
        <path d="M12 3v3m0 12v3M4.6 6.6l2.1 2.1m10.6 10.6 2.1 2.1M3 12h3m12 0h3M6.7 17.3l-2.1 2.1m14.8-12.8-2.1 2.1" />
      </svg>
      <span>{display}</span>
    </div>
  );
}
