export function temperatureToColor(temp: number, min: number, max: number): [number, number, number] {
  const t = max === min ? 0.5 : (temp - min) / (max - min);
  const clamped = Math.max(0, Math.min(1, t));

  if (clamped < 0.25) {
    const s = clamped / 0.25;
    return [0, Math.round(s * 255), 255];
  } else if (clamped < 0.5) {
    const s = (clamped - 0.25) / 0.25;
    return [0, 255, Math.round((1 - s) * 255)];
  } else if (clamped < 0.75) {
    const s = (clamped - 0.5) / 0.25;
    return [Math.round(s * 255), 255, 0];
  } else {
    const s = (clamped - 0.75) / 0.25;
    return [255, Math.round((1 - s) * 255), 0];
  }
}

export function speedToColor(speed: number, maxSpeed: number): [number, number, number] {
  const t = maxSpeed === 0 ? 0 : speed / maxSpeed;
  const clamped = Math.max(0, Math.min(1, t));

  if (clamped < 0.5) {
    const s = clamped / 0.5;
    return [Math.round(s * 255), Math.round(s * 255), 255];
  } else {
    const s = (clamped - 0.5) / 0.5;
    return [255, Math.round((1 - s) * 255), Math.round((1 - s) * 255)];
  }
}

export function severityColor(severity: string): string {
  switch (severity) {
    case 'high': return '#ff4444';
    case 'medium': return '#ffaa00';
    case 'low': return '#44aa44';
    default: return '#888888';
  }
}

export function sourceTypeLabel(type: string): string {
  switch (type) {
    case 'ac': return 'AC Unit';
    case 'exhaust': return 'Exhaust';
    case 'fan': return 'Fan';
    case 'heat_source': return 'Heat Source';
    default: return type;
  }
}

export function sourceTypeColor(type: string): string {
  switch (type) {
    case 'ac': return '#4488ff';
    case 'exhaust': return '#888888';
    case 'fan': return '#44bb44';
    case 'heat_source': return '#ff4444';
    default: return '#aaaaaa';
  }
}
