import React from 'react';
import { useSimulationStore } from '../stores/simulationStore';
import { severityColor, sourceTypeLabel } from '../utils/colormap';

const StatisticsPanel: React.FC = () => {
  const { result, currentStep, isRunning } = useSimulationStore();

  if (!result) {
    return (
      <div style={{
        height: 180, background: '#1e1e32', borderTop: '1px solid #333',
        padding: 8, fontSize: 12, color: '#888',
      }}>
        <span>No simulation data. Click "Init" then "Run" or "Step".</span>
      </div>
    );
  }

  const { statistics, problems } = result.analysis;

  const statItem = (label: string, value: string) => (
    <div style={{ marginBottom: 2 }}>
      <span style={{ color: '#888' }}>{label}: </span>
      <span style={{ color: '#ddd' }}>{value}</span>
    </div>
  );

  return (
    <div style={{
      height: 200, background: '#1e1e32', borderTop: '1px solid #333',
      padding: 8, fontSize: 11, color: '#ccc', overflowY: 'auto',
      display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8,
    }}>
      <div>
        <div style={{ color: '#88a', fontWeight: 'bold', marginBottom: 4 }}>
          Flow Statistics (Step: {currentStep})
        </div>
        {statItem('Avg Speed', statistics.avg_speed.toFixed(4))}
        {statItem('Max Speed', statistics.max_speed.toFixed(4))}
        {statItem('Avg Vel X', statistics.avg_velocity_x.toFixed(4))}
        {statItem('Avg Vel Y', statistics.avg_velocity_y.toFixed(4))}
        {statItem('Fluid Cells', statistics.fluid_cells.toString())}
      </div>
      <div>
        <div style={{ color: '#88a', fontWeight: 'bold', marginBottom: 4 }}>Thermal</div>
        {statItem('Avg Temp', `${statistics.avg_temperature.toFixed(1)}°C`)}
        {statItem('Min Temp', `${statistics.min_temperature.toFixed(1)}°C`)}
        {statItem('Max Temp', `${statistics.max_temperature.toFixed(1)}°C`)}
        {statItem('Dead Zones', `${statistics.dead_zone_pct.toFixed(1)}%`)}
        {statItem('Hot Zones', `${statistics.hot_zone_pct.toFixed(1)}%`)}
        {statItem('Cold Zones', `${statistics.cold_zone_pct.toFixed(1)}%`)}
      </div>
      <div>
        <div style={{ color: '#88a', fontWeight: 'bold', marginBottom: 4 }}>
          Problems ({problems.length})
        </div>
        {problems.length === 0 && <div style={{ color: '#4a4' }}>✓ No issues detected</div>}
        {problems.map((p, i) => (
          <div key={i} style={{
            marginBottom: 4, padding: '4px 6px',
            background: '#15152a', borderRadius: 3,
            borderLeft: `3px solid ${severityColor(p.severity)}`,
          }}>
            <div style={{ color: severityColor(p.severity), fontWeight: 'bold', textTransform: 'uppercase', fontSize: 10 }}>
              {p.severity} - {p.type.replace(/_/g, ' ')}
            </div>
            <div style={{ color: '#aaa' }}>{p.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatisticsPanel;
