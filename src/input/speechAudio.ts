export interface PreparedSpeech {
  audio: Float32Array;
  durationSeconds: number;
  peak: number;
  rms: number;
  hasSpeech: boolean;
}

/**
 * Remove near-silent recordings before they reach Whisper (which may otherwise
 * hallucinate phrases), trim leading/trailing silence and gently normalise
 * the peak so quiet speech is more consistent.
 */
export function prepareSpeechAudio(audio: Float32Array, sampleRate = 16000): PreparedSpeech {
  const durationSeconds = audio.length / sampleRate;
  let peak = 0;
  let sumSquares = 0;
  for (const value of audio) {
    const absolute = Math.abs(value);
    if (absolute > peak) peak = absolute;
    sumSquares += value * value;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, audio.length));
  const hasSpeech = audio.length >= sampleRate * 0.25 && peak >= 0.01 && rms >= 0.002;
  if (!hasSpeech) return { audio, durationSeconds, peak, rms, hasSpeech: false };

  const threshold = Math.max(peak * 0.04, 0.003);
  let first = 0;
  while (first < audio.length && Math.abs(audio[first]) < threshold) first++;
  let last = audio.length - 1;
  while (last > first && Math.abs(audio[last]) < threshold) last--;
  const pad = Math.round(sampleRate * 0.15);
  const start = Math.max(0, first - pad);
  const end = Math.min(audio.length, last + 1 + pad);
  const trimmed = audio.subarray(start, end);
  let trimmedPeak = 0;
  for (const value of trimmed) trimmedPeak = Math.max(trimmedPeak, Math.abs(value));
  const gain = trimmedPeak > 0 ? Math.min(4, 0.9 / trimmedPeak) : 1;
  const normalised = new Float32Array(trimmed.length);
  for (let index = 0; index < trimmed.length; index++) {
    normalised[index] = Math.max(-1, Math.min(1, trimmed[index] * gain));
  }
  return { audio: normalised, durationSeconds, peak, rms, hasSpeech: true };
}
