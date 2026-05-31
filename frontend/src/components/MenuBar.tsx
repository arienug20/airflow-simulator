import React, { useState } from 'react';
import { useSimulationStore } from '../stores/simulationStore';
import { saveProject, loadProject, listProjects, uploadProject } from '../utils/api';

const MenuBar: React.FC = () => {
  const { fileName, setFileName, loadConfig, reset, isDirty, setIsDirty,
    settings, obstacles, sources } = useSimulationStore();
  const [showOpen, setShowOpen] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [fileList, setFileList] = useState<string[]>([]);
  const [saveName, setSaveName] = useState(fileName);
  const [statusMsg, setStatusMsg] = useState('');

  const handleNew = () => {
    if (isDirty && !window.confirm('Discard unsaved changes?')) return;
    reset();
    setFileName('untitled');
    setStatusMsg('New project');
    setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleOpen = async () => {
    try {
      const files = await listProjects();
      setFileList(files);
      setShowOpen(true);
    } catch (e) {
      setStatusMsg('Error listing files');
    }
  };

  const handleOpenFile = async (name: string) => {
    try {
      const config = await loadProject(name);
      loadConfig(config);
      setFileName(name);
      setIsDirty(false);
      setShowOpen(false);
      setStatusMsg(`Loaded: ${name}`);
    } catch (e) {
      setStatusMsg('Error loading file');
    }
    setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleSave = () => {
    setSaveName(fileName);
    setShowSave(true);
  };

  const handleSaveConfirm = async () => {
    try {
      const config = {
        nx: settings.nx, ny: settings.ny,
        viscosity: settings.viscosity, tau: settings.tau,
        thermal_diffusivity: settings.thermalDiffusivity,
        ambient_temperature: settings.ambientTemperature,
        steps_per_frame: settings.stepsPerFrame,
        obstacles, sources,
      };
      await saveProject(saveName, config);
      setFileName(saveName);
      setIsDirty(false);
      setShowSave(false);
      setStatusMsg(`Saved: ${saveName}`);
    } catch (e) {
      setStatusMsg('Error saving file');
    }
    setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadProject(file);
      const name = file.name.replace('.json', '');
      await handleOpenFile(name);
    } catch (err) {
      setStatusMsg('Error importing file');
    }
    setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleExport = () => {
    const config = {
      nx: settings.nx, ny: settings.ny,
      viscosity: settings.viscosity, tau: settings.tau,
      thermal_diffusivity: settings.thermalDiffusivity,
      ambient_temperature: settings.ambientTemperature,
      steps_per_frame: settings.stepsPerFrame,
      obstacles, sources,
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const menuBtnStyle: React.CSSProperties = {
    padding: '4px 10px', fontSize: 12, border: 'none',
    background: 'transparent', color: '#aaa', cursor: 'pointer',
  };

  const dialogOverlay: React.CSSProperties = {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.6)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  };

  const dialogBox: React.CSSProperties = {
    background: '#1e1e32', padding: 20, borderRadius: 8,
    width: 350, border: '1px solid #444',
  };

  return (
    <>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        background: '#181830', borderBottom: '1px solid #333', height: 30,
      }}>
        <span style={{ padding: '0 12px', color: '#6af', fontWeight: 'bold', fontSize: 13 }}>
          AirFlow Simulator
        </span>
        <button style={menuBtnStyle} onClick={handleNew}>New</button>
        <button style={menuBtnStyle} onClick={handleOpen}>Open</button>
        <button style={menuBtnStyle} onClick={handleSave}>Save</button>
        <button style={menuBtnStyle} onClick={handleExport}>Export</button>
        <label style={{ ...menuBtnStyle, cursor: 'pointer' }}>
          Import
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
        </label>
        <span style={{ marginLeft: 'auto', padding: '0 12px', color: '#666', fontSize: 11 }}>
          {fileName}{isDirty ? ' *' : ''} {statusMsg && `| ${statusMsg}`}
        </span>
      </div>

      {showOpen && (
        <div style={dialogOverlay} onClick={() => setShowOpen(false)}>
          <div style={dialogBox} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: '#ccc', margin: '0 0 12px' }}>Open Project</h3>
            {fileList.length === 0 && <div style={{ color: '#888', fontSize: 12 }}>No saved projects</div>}
            {fileList.map((f) => (
              <div key={f} style={{
                padding: '8px', marginBottom: 4, background: '#15152a',
                borderRadius: 4, cursor: 'pointer', color: '#bbb',
              }} onClick={() => handleOpenFile(f)}>{f}</div>
            ))}
            <button style={{ marginTop: 12, padding: '6px 16px', background: '#2a2a3e', border: '1px solid #555', borderRadius: 4, color: '#ccc', cursor: 'pointer' }}
              onClick={() => setShowOpen(false)}>Cancel</button>
          </div>
        </div>
      )}

      {showSave && (
        <div style={dialogOverlay} onClick={() => setShowSave(false)}>
          <div style={dialogBox} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: '#ccc', margin: '0 0 12px' }}>Save Project</h3>
            <input type="text" value={saveName}
              style={{ width: '100%', padding: '8px', background: '#1a1a2e', border: '1px solid #444', borderRadius: 4, color: '#ddd', fontSize: 13 }}
              onChange={(e) => setSaveName(e.target.value)} />
            <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={{ padding: '6px 16px', background: '#2a2a3e', border: '1px solid #555', borderRadius: 4, color: '#ccc', cursor: 'pointer' }}
                onClick={() => setShowSave(false)}>Cancel</button>
              <button style={{ padding: '6px 16px', background: '#2a3a5c', border: '1px solid #4488ff', borderRadius: 4, color: '#88bbff', cursor: 'pointer' }}
                onClick={handleSaveConfirm}>Save</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MenuBar;
