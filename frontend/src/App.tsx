import React, { useState } from 'react';
import MenuBar from './components/MenuBar';
import Toolbar from './components/Toolbar';
import Canvas from './components/Canvas';
import PropertiesPanel from './components/PropertiesPanel';
import StatisticsPanel from './components/StatisticsPanel';
import SettingsDialog from './components/SettingsDialog';
import './App.css';

const App: React.FC = () => {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="app">
      <MenuBar />
      <Toolbar />
      <div className="main-area">
        <div className="canvas-area">
          <Canvas />
          <div className="canvas-footer">
            <span>Click & drag to place obstacles/sources | Use toolbar to change mode</span>
            <button className="settings-btn" onClick={() => setSettingsOpen(true)}>⚙ Settings</button>
          </div>
          <StatisticsPanel />
        </div>
        <PropertiesPanel />
      </div>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};

export default App;
