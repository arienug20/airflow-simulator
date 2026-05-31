import { describe, it, expect } from 'vitest';
import { temperatureToColor, speedToColor, severityColor, sourceTypeLabel, sourceTypeColor } from '../utils/colormap';

describe('colormap utilities', () => {
  describe('temperatureToColor', () => {
    it('returns blue for minimum temperature', () => {
      const [r, g, b] = temperatureToColor(0, 0, 100);
      expect(r).toBe(0);
      expect(b).toBe(255);
    });

    it('returns red for maximum temperature', () => {
      const [r, g, b] = temperatureToColor(100, 0, 100);
      expect(r).toBe(255);
      expect(g).toBe(0);
    });

    it('handles equal min and max', () => {
      const color = temperatureToColor(50, 50, 50);
      expect(color).toHaveLength(3);
    });

    it('clamps values outside range', () => {
      const cold = temperatureToColor(-10, 0, 100);
      expect(cold[0]).toBe(0);
      const hot = temperatureToColor(200, 0, 100);
      expect(hot[0]).toBe(255);
    });
  });

  describe('speedToColor', () => {
    it('returns blue-ish for zero speed', () => {
      const [r, g, b] = speedToColor(0, 1);
      expect(r).toBe(0);
      expect(g).toBe(0);
    });

    it('returns red-ish for max speed', () => {
      const [r, g, b] = speedToColor(1, 1);
      expect(r).toBe(255);
    });

    it('handles zero max speed', () => {
      const color = speedToColor(0, 0);
      expect(color).toHaveLength(3);
    });
  });

  describe('severityColor', () => {
    it('returns correct colors for severity levels', () => {
      expect(severityColor('high')).toBe('#ff4444');
      expect(severityColor('medium')).toBe('#ffaa00');
      expect(severityColor('low')).toBe('#44aa44');
    });
  });

  describe('sourceTypeLabel', () => {
    it('returns correct labels', () => {
      expect(sourceTypeLabel('ac')).toBe('AC Unit');
      expect(sourceTypeLabel('exhaust')).toBe('Exhaust');
      expect(sourceTypeLabel('fan')).toBe('Fan');
      expect(sourceTypeLabel('heat_source')).toBe('Heat Source');
    });
  });

  describe('sourceTypeColor', () => {
    it('returns hex colors', () => {
      expect(sourceTypeColor('ac')).toMatch(/^#[0-9a-f]{6}$/);
      expect(sourceTypeColor('heat_source')).toMatch(/^#[0-9a-f]{6}$/);
    });
  });
});
