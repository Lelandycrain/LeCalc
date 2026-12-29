import { describe, expect, it } from 'vitest';
import { prepareSpeechAudio } from './speechAudio';

function tone(seconds: number, amplitude = 0.1, sampleRate = 16000): Float32Array {
  const data = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < data.length; i++) data[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * amplitude;
  return data;
}

describe('speech signal preparation', () => {
  it('rejects silence and clips that are too short', () => {
    const silence = new Float32Array(16000);
    expect(prepareSpeechAudio(silence).hasSpeech).toBe(false);
    expect(prepareSpeechAudio(new Float32Array(0)).hasSpeech).toBe(false);
    expect(prepareSpeechAudio(tone(0.1, 0.2)).hasSpeech).toBe(false);
  });

  it('trims silence around speech and normalises its peak', () => {
    const data = new Float32Array(16000 * 2);
    const voiced = tone(1, 0.3);
    data.set(voiced, 4000);
    const result = prepareSpeechAudio(data);
    expect(result.hasSpeech).toBe(true);
    expect(result.audio.length).toBeLessThan(data.length);
    expect(result.audio.length).toBeGreaterThan(voiced.length * 0.9);
    const peak = Math.max(...Array.from(result.audio, value => Math.abs(value)));
    expect(peak).toBeGreaterThan(0.85);
    expect(peak).toBeLessThanOrEqual(0.91);
  });
});
