import React from 'react';
import { useSimulationStore } from '../stores/simulationStore';
import { createSimulation, stepSimulation, SimulationWebSocket } from '../utils/api';

const Toolbar: React.FC = () => {
  const {
    settings, obstacles, sources, isRunning, vizMode, showVectors,
    placementMode, setRunning, setResult, setCurrentStep, setVizMode,
    setShowVectors, setPlacementMode, setSettings, setIsConnected,
  } = useSimulationStore();
  const wsRef = React.useRef<SimulationWebSocket | null>(null);

  const handleCreate = async () => {
    try {
      const config = {
        nx: settings.nx,
        ny: settings.ny,
        viscosity: settings.viscosity,
        tau: settings.tau,
        thermal_diffusivity: settings.thermalDiffusivity,
        ambient_temperature: settings.ambientTemperature,
        steps_per_frame: settings.stepsPerFrame,
        obstacles: obstacles.map((o) => ({
          shape: o.shape,
          x: o.x, y: o.y,
          width: o.width, height: o.height,
          cx: o.cx, cy: o.cy, radius: o.radius,
        })),
        sources: sources.map((s) => ({
          type: s.type,
          x: s.x, y_start: s.y_start, y_end: s.y_end,
          velocity: s.velocity, direction: s.direction,
          temperature: s.temperature, pressure: s.pressure,
        })),
      };
      await createSimulation(config);
    } catch (e) {
      console.error('Create simulation error:', e);
    }
  };

  const handleStep = async () => {
    try {
      const result = await stepSimulation(settings.stepsPerFrame);
      setResult(result);
      setCurrentStep(result.step);
    } catch (e) {
      console.error('Step error:', e);
    }
  };

  const handleStart = async () => {
    await handleCreate();
    try {
      const ws = new SimulationWebSocket(
        (data) => {
          if (data.action === 'frame') {
            setResult(data);
            setCurrentStep(data.step);
          }
        },
        (err) => {
          console.error('WS error:', err);
          setRunning(false);
          setIsConnected(false);
        }
      );
      await ws.connect();
      wsRef.current = ws;
      setRunning(true);
      setIsConnected(true);
      ws.start(settings.stepsPerFrame);
    } catch (e) {
      console.error('WS connect error:', e);
    }
  };

  const handleStop = () => {
    wsRef.current?.stop();
    wsRef.current?.close();
    wsRef.current = null;
    setRunning(false);
    setIsConnected(false);
  };

  const btnStyle = (active: boolean = false): React.CSSProperties => ({
    padding: '6px 12px',
    fontSize: 12,
    border: active ? '1px solid #4488ff' : '1px solid #555',
    borderRadius: 4,
    background: active ? '#2a3a5c' : '#2a2a3e',
    color: active ? '#88bbff' : '#ccc',
    cursor: 'pointer',
  });

  const sectionStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 4,
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '6px 12px', background: '#1e1e32',
      borderBottom: '1px solid #333', flexWrap: 'wrap',
    }}>
      <div style={sectionStyle}>
        <button style={btnStyle()} onClick={handleCreate}>Init</button>
        <button style={btnStyle()} onClick={handleStep} disabled={isRunning}>Step</button>
        {!isRunning ? (
          <button style={btnStyle(true)} onClick={handleStart}>▶ Run</button>
        ) : (
          <button style={btnStyle(true)} onClick={handleStop}>■ Stop</button>
        )}
      </div>

      <div style={{ width: 1, height: 24, background: '#444' }} />

      <div style={sectionStyle}>
        <span style={{ color: '#888', fontSize: 11 }}>View:</span>
        {(['temperature', 'speed', 'combined'] as const).map((m) => (
          <button key={m} style={btnStyle(vizMode === m)} onClick={() => setVizMode(m)}>
            {m.charAt(0).toUpperCase() + m.slice(1)}
          </button>
        ))}
        <label style={{ color: '#888', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
          <input type="checkbox" checked={showVectors} onChange={(e) => setShowVectors(e.target.checked)} />
          Vectors
        </label>
      </div>

      <div style={{ width: 1, height: 24, background: '#444' }} />

      <div style={sectionStyle}>
        <span style={{ color: '#888', fontSize: 11 }}>Place:</span>
        <button style={btnStyle(placementMode === 'select')} onClick={() => setPlacementMode('select')}>Select</button>
        <button style={btnStyle(placementMode === 'obstacle_rect')} onClick={() => setPlacementMode('obstacle_rect')}>+ Rect</button>
        <button style={btnStyle(placementMode === 'obstacle_circle')} onClick={() => setPlacementMode('obstacle_circle')}>+ Circle</button>
        <button style={btnStyle(placementMode === 'source_ac')} onClick={() => setPlacementMode('source_ac')}>+ AC</button>
        <button style={btnStyle(placementMode === 'source_exhaust')} onClick={() => setPlacementMode('source_exhaust')}>+ Exhaust</button>
        <button style={btnStyle(placementMode === 'source_fan')} onClick={() => setPlacementMode('source_fan')}>+ Fan</button>
        <button style={btnStyle(placementMode === 'source_heat')} onClick={() => setPlacementMode('source_heat')}>+ Heat</button>
      </div>
    </div>
  );
};

export default Toolbar;
