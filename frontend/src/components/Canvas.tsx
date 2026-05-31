import React, { useRef, useEffect, useCallback } from 'react';
import { useSimulationStore } from '../stores/simulationStore';
import { temperatureToColor, speedToColor, sourceTypeColor } from '../utils/colormap';

const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { result, vizMode, showVectors, settings, obstacles, sources, placementMode, setPlacementMode, addObstacle, addSource, setSelectedItemId } = useSimulationStore();
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const cellW = 800 / settings.nx;
  const cellH = 600 / settings.ny;

  const drawHeatmap = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!result) return;
    const { thermal, flow } = result;

    let data: number[][] = [];
    let min = 0;
    let max = 1;

    if (vizMode === 'temperature' || vizMode === 'combined') {
      data = thermal.temperature;
      min = thermal.min_temp;
      max = thermal.max_temp;
    } else {
      data = flow.speed;
      const flatSpeed = data.flat();
      min = 0;
      max = Math.max(...flatSpeed, 0.001);
    }

    const w = 800;
    const h = 600;
    const imgData = ctx.createImageData(w, h);

    for (let py = 0; py < h; py++) {
      const rowIdx = Math.min(Math.floor(py / cellH), data.length - 1);
      for (let px = 0; px < w; px++) {
        const colIdx = Math.min(Math.floor(px / cellW), (data[0]?.length ?? 1) - 1);
        const val = data[rowIdx]?.[colIdx] ?? 0;
        const idx = (py * w + px) * 4;

        let r: number, g: number, b: number;
        if (vizMode === 'speed') {
          [r, g, b] = speedToColor(val, max);
        } else {
          [r, g, b] = temperatureToColor(val, min, max);
        }
        imgData.data[idx] = r;
        imgData.data[idx + 1] = g;
        imgData.data[idx + 2] = b;
        imgData.data[idx + 3] = 200;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [result, vizMode, cellW, cellH]);

  const drawVectors = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!result || !showVectors) return;
    const { ux, uy } = result.flow;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;

    const step = Math.max(4, Math.floor(Math.max(settings.nx, settings.ny) / 25));

    for (let j = 0; j < uy.length; j += step) {
      for (let i = 0; i < ux[0].length; i += step) {
        const vx = ux[j]?.[i] ?? 0;
        const vy = uy[j]?.[i] ?? 0;
        const mag = Math.sqrt(vx * vx + vy * vy);
        if (mag < 0.001) continue;

        const x = i * cellW + cellW / 2;
        const y = j * cellH + cellH / 2;
        const scale = Math.min(cellW * step, 20) / Math.max(mag, 0.01);
        const ex = x + vx * scale;
        const ey = y + vy * scale;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        const angle = Math.atan2(ey - y, ex - x);
        const headLen = 3;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - headLen * Math.cos(angle - 0.5), ey - headLen * Math.sin(angle - 0.5));
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - headLen * Math.cos(angle + 0.5), ey - headLen * Math.sin(angle + 0.5));
        ctx.stroke();
      }
    }
  }, [result, showVectors, settings, cellW, cellH]);

  const drawObstacles = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = 'rgba(60, 60, 60, 0.85)';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (const obs of obstacles) {
      if (obs.shape === 'rectangle') {
        const x = obs.x * cellW;
        const y = obs.y * cellH;
        const w = (obs.width ?? 5) * cellW;
        const h = (obs.height ?? 5) * cellH;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        if (obs.label) {
          ctx.fillStyle = '#fff';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(obs.label, x + w / 2, y + h / 2 + 4);
          ctx.fillStyle = 'rgba(60, 60, 60, 0.85)';
        }
      } else if (obs.shape === 'circle') {
        const cx = (obs.cx ?? obs.x) * cellW;
        const cy = (obs.cy ?? obs.y) * cellH;
        const r = (obs.radius ?? 3) * cellW;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (obs.label) {
          ctx.fillStyle = '#fff';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(obs.label, cx, cy + 4);
          ctx.fillStyle = 'rgba(60, 60, 60, 0.85)';
        }
      }
    }
  }, [obstacles, cellW, cellH]);

  const drawSources = useCallback((ctx: CanvasRenderingContext2D) => {
    for (const src of sources) {
      const color = sourceTypeColor(src.type);
      const x = src.x * cellW;
      const yStart = src.y_start * cellH;
      const yEnd = src.y_end * cellH;

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(x - 4, yStart, 8, yEnd - yStart);
      ctx.globalAlpha = 1.0;

      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 4, yStart, 8, yEnd - yStart);

      const dir = src.direction ?? [1, 0];
      const arrowLen = 12;
      const midY = (yStart + yEnd) / 2;
      ctx.beginPath();
      ctx.moveTo(x, midY);
      ctx.lineTo(x + dir[0] * arrowLen, midY + dir[1] * arrowLen);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(src.label ?? src.type, x, yStart - 3);
    }
  }, [sources, cellW, cellH]);

  const drawLegend = useCallback((ctx: CanvasRenderingContext2D) => {
    if (!result) return;
    const x = 810;
    const y = 20;
    const w = 20;
    const h = 200;

    let min: number, max: number, label: string;
    if (vizMode === 'speed') {
      const flat = result.flow.speed.flat();
      min = 0;
      max = Math.max(...flat, 0.001);
      label = 'Speed';
    } else {
      min = result.thermal.min_temp;
      max = result.thermal.max_temp;
      label = 'Temp (°C)';
    }

    for (let i = 0; i < h; i++) {
      const t = 1 - i / h;
      const val = min + t * (max - min);
      let color: [number, number, number];
      if (vizMode === 'speed') {
        color = speedToColor(val, max);
      } else {
        color = temperatureToColor(val, min, max);
      }
      ctx.fillStyle = `rgb(${color[0]},${color[1]},${color[2]})`;
      ctx.fillRect(x, y + i, w, 1);
    }

    ctx.fillStyle = '#ccc';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${max.toFixed(1)}`, x + w + 4, y + 8);
    ctx.fillText(`${((min + max) / 2).toFixed(1)}`, x + w + 4, y + h / 2 + 4);
    ctx.fillText(`${min.toFixed(1)}`, x + w + 4, y + h);
    ctx.fillText(label, x, y - 6);
  }, [result, vizMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#444';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 800, 600);

    if (result) {
      drawHeatmap(ctx);
    }
    drawObstacles(ctx);
    drawSources(ctx);
    if (result) {
      drawVectors(ctx);
      drawLegend(ctx);
    }
  }, [result, obstacles, sources, vizMode, showVectors, drawHeatmap, drawVectors, drawObstacles, drawSources, drawLegend]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.floor((e.clientX - rect.left) / cellW);
    const y = Math.floor((e.clientY - rect.top) / cellH);
    dragStart.current = { x, y };
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!dragStart.current) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x2 = Math.floor((e.clientX - rect.left) / cellW);
    const y2 = Math.floor((e.clientY - rect.top) / cellH);

    const x1 = dragStart.current.x;
    const y1 = dragStart.current.y;

    if (placementMode === 'obstacle_rect') {
      const ox = Math.min(x1, x2);
      const oy = Math.min(y1, y2);
      const ow = Math.abs(x2 - x1) || 5;
      const oh = Math.abs(y2 - y1) || 5;
      addObstacle({
        id: `obs_${Date.now()}`,
        shape: 'rectangle',
        x: ox, y: oy,
        width: ow, height: oh,
        label: 'Obstacle',
      });
      setPlacementMode('select');
    } else if (placementMode === 'obstacle_circle') {
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      const r = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 2 || 3;
      addObstacle({
        id: `obs_${Date.now()}`,
        shape: 'circle',
        x: cx, y: cy,
        cx, cy,
        radius: r,
        label: 'Obstacle',
      });
      setPlacementMode('select');
    } else if (placementMode.startsWith('source_')) {
      const srcType = placementMode.replace('source_', '') as any;
      const sy = Math.min(y1, y2);
      const ey = Math.max(y1, y2) || sy + 5;
      const defaults: Record<string, any> = {
        ac: { velocity: 0.1, direction: [1, 0], temperature: 18 },
        exhaust: { velocity: 0, direction: [0, 0], temperature: 25, pressure: 1.0 },
        fan: { velocity: 0.08, direction: [1, 0], temperature: 25 },
        heat_source: { velocity: 0, direction: [0, 0], temperature: 50 },
      };
      const d = defaults[srcType] ?? {};
      addSource({
        id: `src_${Date.now()}`,
        type: srcType,
        x: x1,
        y_start: sy,
        y_end: ey,
        velocity: d.velocity ?? 0.1,
        direction: d.direction ?? [1, 0],
        temperature: d.temperature ?? 25,
        pressure: d.pressure ?? 1.0,
        label: srcType,
      });
      setPlacementMode('select');
    }

    dragStart.current = null;
  };

  const cursorStyle = placementMode === 'select' ? 'default' : 'crosshair';

  return (
    <canvas
      ref={canvasRef}
      width={900}
      height={620}
      style={{ cursor: cursorStyle, background: '#1a1a2e', borderRadius: 4, border: '1px solid #333' }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    />
  );
};

export default Canvas;
