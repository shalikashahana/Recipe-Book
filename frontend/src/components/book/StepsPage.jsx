import React, { useEffect, useState } from 'react';
import { formatTimerSeconds } from '../../lib/recipePresentation';

function playCompletionBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore if audio context is blocked
  }
}

function StepTimer({ seconds }) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setRemaining(seconds);
    setRunning(false);
    setFinished(false);
  }, [seconds]);

  useEffect(() => {
    if (!running) return undefined;

    const timerId = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          setRunning(false);
          setFinished(true);
          playCompletionBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [running]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {finished ? (
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-green/30 bg-green-soft px-3 py-1 text-[12px] font-medium text-green">
          Time is up
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-yellow-soft px-2.5 py-1 text-[12px] font-medium tabular-nums text-yellow-ink">
          <span aria-hidden="true">⏱</span>
          <span>{running || remaining !== seconds ? clockText : formatTimerSeconds(seconds)}</span>
        </span>
      )}

      {!finished && (
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="inline-flex h-8 cursor-pointer items-center rounded-sm border border-line-strong bg-card px-2.5 text-[12px] font-medium text-ink transition-colors duration-fast hover:bg-surface"
        >
          {running ? 'Pause' : remaining < seconds ? 'Resume' : 'Start timer'}
        </button>
      )}

      {(running || remaining !== seconds || finished) && (
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setFinished(false);
            setRemaining(seconds);
          }}
          className="inline-flex h-8 cursor-pointer items-center rounded-sm px-2 text-[12px] font-medium text-muted hover:text-ink"
        >
          Reset
        </button>
      )}
    </div>
  );
}

/**
 * Method Steps Page: renders 1-3 steps cleanly with big step numbers and optional countdown timers.
 */
export function StepsPage({ steps = [] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="border-b border-line pb-2.5">
        <h2 className="m-0 font-display text-[22px] font-medium text-ink">
          Method
        </h2>
      </div>

      <ol className="m-0 flex list-none flex-col divide-y divide-line p-0">
        {steps.map((step) => (
          <li
            key={step.id || step.step_number}
            className="flex gap-3.5 py-3.5 first:pt-1 last:pb-1"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-[13px] font-medium tabular-nums text-ink">
              {String(step.step_number).padStart(2, '0')}
            </span>

            <div className="flex flex-1 flex-col gap-1">
              <h3 className="m-0 font-display text-[17px] font-medium text-ink">
                {step.title}
              </h3>
              <p className="m-0 text-[14px] leading-relaxed text-ink/85">
                {step.instruction}
              </p>
              {step.timer_seconds > 0 && <StepTimer seconds={step.timer_seconds} />}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
