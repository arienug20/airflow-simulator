import React, { useState } from 'react';
import { useSimulationStore } from '../stores/simulationStore';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SettingsDialog: React.FC<Props> = ({ open, onClose }) => {
  const { settings, setSettings } = useSimulationStore();
  const [local, setLocal] = useState({ ...settings });

  if (!open) return null;

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '6px 8px', fontSize: 13,
    background: '#1a1a2e', border: '1px solid #444', borderRadius: 4,
    color: '#ddd', boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = { color: '#888', fontSize: 11, marginBottom: 2, display: 'block' };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.6)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }} onClick={onClose}>
      <div style={{
        background: '#1e1e32', padding: 24, borderRadius: 8,
        width: 400, maxHeight: '80vh', overflowY: 'auto',
        border: '1px solid #444',
      }} onClick={(e) => e.stopPropagation()}>
        <h2 style={{ color: '#ccc', margin: '0 0 16px', fontSize: 16 }}>Simulation Settings</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Grid Width (NX)</label>
            <input type="number" style={inputStyle} value={local.nx}
              onChange={(e) => setLocal({ ...local, nx: parseInt(e.target.value) || 50 })} />
          </div>
          <div>
            <label style={labelStyle}>Grid Height (NY)</label>
            <input type="number" style={inputStyle} value={local.ny}
              onChange={(e) => setLocal({ ...local, ny: parseInt(e.target.value) || 50 })} />
          </div>
          <div>
            <label style={labelStyle}>Kinematic Viscosity</label>
            <input type="number" step="0.001" style={inputStyle} value={local.viscosity}
              onChange={(e) => setLocal({ ...local, viscosity: parseFloat(e.target.value) || 0.02 })} />
          </div>
          <div>
            <label style={labelStyle}>Relaxation Time (τ)</label>
            <input type="number" step="0.01" style={inputStyle}
              value={local.tau ?? (3 * local.viscosity + 0.5)}
              onChange={(e) => setLocal({ ...local, tau: parseFloat(e.target.value) || null })} />
          </div>
          <div>
            <label style={labelStyle}>Thermal Diffusivity</label>
            <input type="number" step="0.001" style={inputStyle} value={local.thermalDiffusivity}
              onChange={(e) => setLocal({ ...local, thermalDiffusivity: parseFloat(e.target.value) || 0.01 })} />
          </div>
          <div>
            <label style={labelStyle}>Ambient Temperature (°C)</label>
            <input type="number" step="0.5" style={inputStyle} value={local.ambientTemperature}
              onChange={(e) => setLocal({ ...local, ambientTemperature: parseFloat(e.target.value) || 25 })} />
          </div>
          <div>
            <label style={labelStyle}>Steps per Frame</label>
            <input type="number" style={inputStyle} value={local.stepsPerFrame}
              onChange={(e) => setLocal({ ...local, stepsPerFrame: parseInt(e.target.value) || 10 })} />
          </div>
        </div>

        <div style={{ marginTop: 20, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button style={{
            padding: '8px 16px', border: '1px solid #555', borderRadius: 4,
            background: '#2a2a3e', color: '#ccc', cursor: 'pointer',
          }} onClick={onClose}>Cancel</button>
          <button style={{
            padding: '8px 16px', border: '1px solid #4488ff', borderRadius: 4,
            background: '#2a3a5c', color: '#88bbff', cursor: 'pointer',
          }} onClick={() => {
            setSettings(local);
            onClose();
          }}>Apply</button>
        </div>
      </div>
    </div>
  );
};

export default SettingsDialog;
