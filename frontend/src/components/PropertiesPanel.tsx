import React from 'react';
import { useSimulationStore } from '../stores/simulationStore';
import { OBSTACLE_PRESETS } from '../types';
import { sourceTypeColor, sourceTypeLabel } from '../utils/colormap';

const PropertiesPanel: React.FC = () => {
  const {
    obstacles, sources, selectedItemId, settings, setSettings,
    updateObstacle, removeObstacle, updateSource, removeSource, setSelectedItemId,
  } = useSimulationStore();

  const selectedObs = obstacles.find((o) => o.id === selectedItemId);
  const selectedSrc = sources.find((s) => s.id === selectedItemId);

  const labelStyle: React.CSSProperties = { color: '#888', fontSize: 11, marginBottom: 2 };
  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '4px 6px', fontSize: 12,
    background: '#1a1a2e', border: '1px solid #444', borderRadius: 3,
    color: '#ddd', boxSizing: 'border-box',
  };

  return (
    <div style={{
      width: 240, background: '#1e1e32', borderLeft: '1px solid #333',
      padding: 8, overflowY: 'auto', fontSize: 12, color: '#ccc',
    }}>
      <h3 style={{ margin: '0 0 8px', color: '#aaa', fontSize: 13 }}>Properties</h3>

      <div style={{ marginBottom: 12, padding: 8, background: '#15152a', borderRadius: 4 }}>
        <div style={{ color: '#88a', fontSize: 11, marginBottom: 4, fontWeight: 'bold' }}>Room Settings</div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Grid NX</div>
          <input type="number" style={inputStyle} value={settings.nx}
            onChange={(e) => setSettings({ nx: parseInt(e.target.value) || 50 })} />
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Grid NY</div>
          <input type="number" style={inputStyle} value={settings.ny}
            onChange={(e) => setSettings({ ny: parseInt(e.target.value) || 50 })} />
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Viscosity</div>
          <input type="number" step="0.001" style={inputStyle} value={settings.viscosity}
            onChange={(e) => setSettings({ viscosity: parseFloat(e.target.value) || 0.02 })} />
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Thermal Diffusivity</div>
          <input type="number" step="0.001" style={inputStyle} value={settings.thermalDiffusivity}
            onChange={(e) => setSettings({ thermalDiffusivity: parseFloat(e.target.value) || 0.01 })} />
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Ambient Temp (°C)</div>
          <input type="number" step="0.5" style={inputStyle} value={settings.ambientTemperature}
            onChange={(e) => setSettings({ ambientTemperature: parseFloat(e.target.value) || 25 })} />
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={labelStyle}>Steps/Frame</div>
          <input type="number" style={inputStyle} value={settings.stepsPerFrame}
            onChange={(e) => setSettings({ stepsPerFrame: parseInt(e.target.value) || 10 })} />
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#88a', fontSize: 11, marginBottom: 6, fontWeight: 'bold' }}>
          Obstacle Presets
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {Object.entries(OBSTACLE_PRESETS).map(([key, preset]) => (
            <button key={key} style={{
              padding: '3px 8px', fontSize: 10, border: '1px solid #555',
              borderRadius: 3, background: '#2a2a3e', color: '#bbb', cursor: 'pointer',
            }} onClick={() => {
              const id = `obs_${Date.now()}`;
              const { addObstacle, setPlacementMode } = useSimulationStore.getState();
              if (preset.shape === 'circle') {
                addObstacle({
                  id, shape: 'circle',
                  x: 30, y: 30, cx: 30, cy: 30,
                  radius: preset.radius ?? 3,
                  label: preset.label,
                });
              } else {
                addObstacle({
                  id, shape: 'rectangle',
                  x: 20, y: 20,
                  width: preset.width ?? 5,
                  height: preset.height ?? 5,
                  label: preset.label,
                });
              }
              setPlacementMode('select');
            }}>
              {preset.label ?? key}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#88a', fontSize: 11, marginBottom: 4, fontWeight: 'bold' }}>
          Obstacles ({obstacles.length})
        </div>
        {obstacles.map((o) => (
          <div key={o.id} style={{
            padding: '4px 6px', marginBottom: 2, background: selectedItemId === o.id ? '#2a3a5c' : '#15152a',
            borderRadius: 3, cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
          }} onClick={() => setSelectedItemId(o.id)}>
            <span>{o.label ?? o.shape} ({o.x},{o.y})</span>
            <button style={{ background: 'none', border: 'none', color: '#f44', cursor: 'pointer', fontSize: 11 }}
              onClick={(e) => { e.stopPropagation(); removeObstacle(o.id); }}>×</button>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#88a', fontSize: 11, marginBottom: 4, fontWeight: 'bold' }}>
          Sources ({sources.length})
        </div>
        {sources.map((s) => (
          <div key={s.id} style={{
            padding: '4px 6px', marginBottom: 2, background: selectedItemId === s.id ? '#2a3a5c' : '#15152a',
            borderRadius: 3, cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
          }} onClick={() => setSelectedItemId(s.id)}>
            <span>
              <span style={{
                display: 'inline-block', width: 8, height: 8, borderRadius: 4,
                background: sourceTypeColor(s.type), marginRight: 4,
              }} />
              {s.label ?? sourceTypeLabel(s.type)}
            </span>
            <button style={{ background: 'none', border: 'none', color: '#f44', cursor: 'pointer', fontSize: 11 }}
              onClick={(e) => { e.stopPropagation(); removeSource(s.id); }}>×</button>
          </div>
        ))}
      </div>

      {selectedObs && (
        <div style={{ padding: 8, background: '#15152a', borderRadius: 4, marginBottom: 8 }}>
          <div style={{ color: '#88a', fontSize: 11, marginBottom: 4, fontWeight: 'bold' }}>Edit Obstacle</div>
          <div style={{ marginBottom: 4 }}>
            <div style={labelStyle}>Label</div>
            <input style={inputStyle} value={selectedObs.label ?? ''}
              onChange={(e) => updateObstacle(selectedObs.id, { label: e.target.value })} />
          </div>
          {selectedObs.shape === 'rectangle' && (
            <>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>X</div>
                <input type="number" style={inputStyle} value={selectedObs.x}
                  onChange={(e) => updateObstacle(selectedObs.id, { x: parseInt(e.target.value) })} />
              </div>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Y</div>
                <input type="number" style={inputStyle} value={selectedObs.y}
                  onChange={(e) => updateObstacle(selectedObs.id, { y: parseInt(e.target.value) })} />
              </div>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Width</div>
                <input type="number" style={inputStyle} value={selectedObs.width ?? 5}
                  onChange={(e) => updateObstacle(selectedObs.id, { width: parseInt(e.target.value) })} />
              </div>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Height</div>
                <input type="number" style={inputStyle} value={selectedObs.height ?? 5}
                  onChange={(e) => updateObstacle(selectedObs.id, { height: parseInt(e.target.value) })} />
              </div>
            </>
          )}
          {selectedObs.shape === 'circle' && (
            <>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Center X</div>
                <input type="number" style={inputStyle} value={selectedObs.cx ?? 0}
                  onChange={(e) => updateObstacle(selectedObs.id, { cx: parseInt(e.target.value), x: parseInt(e.target.value) })} />
              </div>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Center Y</div>
                <input type="number" style={inputStyle} value={selectedObs.cy ?? 0}
                  onChange={(e) => updateObstacle(selectedObs.id, { cy: parseInt(e.target.value), y: parseInt(e.target.value) })} />
              </div>
              <div style={{ marginBottom: 4 }}>
                <div style={labelStyle}>Radius</div>
                <input type="number" style={inputStyle} value={selectedObs.radius ?? 3}
                  onChange={(e) => updateObstacle(selectedObs.id, { radius: parseInt(e.target.value) })} />
              </div>
            </>
          )}
        </div>
      )}

      {selectedSrc && (
        <div style={{ padding: 8, background: '#15152a', borderRadius: 4 }}>
          <div style={{ color: '#88a', fontSize: 11, marginBottom: 4, fontWeight: 'bold' }}>
            Edit {sourceTypeLabel(selectedSrc.type)}
          </div>
          <div style={{ marginBottom: 4 }}>
            <div style={labelStyle}>Velocity</div>
            <input type="number" step="0.01" style={inputStyle} value={selectedSrc.velocity}
              onChange={(e) => updateSource(selectedSrc.id, { velocity: parseFloat(e.target.value) })} />
          </div>
          <div style={{ marginBottom: 4 }}>
            <div style={labelStyle}>Temperature</div>
            <input type="number" step="0.5" style={inputStyle} value={selectedSrc.temperature}
              onChange={(e) => updateSource(selectedSrc.id, { temperature: parseFloat(e.target.value) })} />
          </div>
          <div style={{ marginBottom: 4 }}>
            <div style={labelStyle}>Direction X</div>
            <input type="number" step="0.1" style={inputStyle} value={selectedSrc.direction?.[0] ?? 1}
              onChange={(e) => updateSource(selectedSrc.id, {
                direction: [parseFloat(e.target.value) || 0, selectedSrc.direction?.[1] ?? 0],
              })} />
          </div>
          <div style={{ marginBottom: 4 }}>
            <div style={labelStyle}>Direction Y</div>
            <input type="number" step="0.1" style={inputStyle} value={selectedSrc.direction?.[1] ?? 0}
              onChange={(e) => updateSource(selectedSrc.id, {
                direction: [selectedSrc.direction?.[0] ?? 1, parseFloat(e.target.value) || 0],
              })} />
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertiesPanel;
