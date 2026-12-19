export type QueueProgress = {
  percent: number;
  color: string;
};

export function queueProgressFor(position: number, queueLength: number): QueueProgress {
  const progress = position <= 1
    ? 1
    : Math.max(0, Math.min(1, (queueLength - position + 1) / Math.max(queueLength, 1)));
  const color =
    position === 1 ? '#16A34A' : progress >= 0.5 ? '#2563EB' : progress >= 0.25 ? '#EAB308' : '#DC2626';
  return { percent: Math.round(progress * 100), color };
}
