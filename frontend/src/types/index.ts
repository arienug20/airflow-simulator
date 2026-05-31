export interface Obstacle {
  id: string;
  shape: 'rectangle' | 'circle';
  x: number;
  y: number;
  width?: number;
  height?: number;
  cx?: number;
  cy?: number;
  radius?: number;
  label?: string;
}

export type SourceType = 'ac' | 'exhaust' | 'fan' | 'heat_source';

export interface Source {
  id: string;
  type: SourceType;
  x: number;
  y_start: number;
  y_end: number;
  velocity: number;
  direction: [number, number];
  temperature: number;
  pressure: number;
  label?: string;
}

export interface SimulationSettings {
  nx: number;
  ny: number;
  viscosity: number;
  tau: number | null;
  thermalDiffusivity: number;
  ambientTemperature: number;
  stepsPerFrame: number;
}

export type VisualizationMode = 'temperature' | 'speed' | 'combined';

export type PlacementMode = 'select' | 'obstacle_rect' | 'obstacle_circle' | 'source_ac' | 'source_exhaust' | 'source_fan' | 'source_heat';

export interface SimulationResult {
  step: number;
  flow: {
    speed: number[][];
    ux: number[][];
    uy: number[][];
  };
  thermal: {
    temperature: number[][];
    min_temp: number;
    max_temp: number;
    avg_temp: number;
  };
  analysis: AnalysisResult;
}

export interface AnalysisResult {
  statistics: {
    avg_speed: number;
    max_speed: number;
    min_speed: number;
    avg_temperature: number;
    max_temperature: number;
    min_temperature: number;
    avg_velocity_x: number;
    avg_velocity_y: number;
    dead_zone_pct: number;
    hot_zone_pct: number;
    cold_zone_pct: number;
    fluid_cells: number;
  };
  problems: Problem[];
  dead_zones: ZoneCluster[];
  hot_spots: ZoneCluster[];
  cold_spots: ZoneCluster[];
}

export interface Problem {
  type: string;
  severity: 'low' | 'medium' | 'high';
  description: string;
  affected_area_pct?: number;
  max_speed?: number;
}

export interface ZoneCluster {
  type: string;
  center_x: number;
  center_y: number;
  area: number;
}

export interface ProjectFile {
  name: string;
  config: SimulationSettings & {
    obstacles: Obstacle[];
    sources: Source[];
  };
}

export const OBSTACLE_PRESETS: Record<string, Partial<Obstacle>> = {
  desk: { shape: 'rectangle', width: 8, height: 4, label: 'Desk' },
  pillar: { shape: 'circle', radius: 3, label: 'Pillar' },
  bookshelf: { shape: 'rectangle', width: 10, height: 2, label: 'Bookshelf' },
  cabinet: { shape: 'rectangle', width: 6, height: 3, label: 'Cabinet' },
  plant: { shape: 'circle', radius: 2, label: 'Plant' },
  partition: { shape: 'rectangle', width: 2, height: 10, label: 'Partition' },
};

export const DEFAULT_SETTINGS: SimulationSettings = {
  nx: 100,
  ny: 100,
  viscosity: 0.02,
  tau: null,
  thermalDiffusivity: 0.01,
  ambientTemperature: 25.0,
  stepsPerFrame: 10,
};

export const SOURCE_DEFAULTS: Record<SourceType, Partial<Source>> = {
  ac: { velocity: 0.1, direction: [1, 0], temperature: 18, pressure: 1.0 },
  exhaust: { velocity: 0, direction: [0, 0], temperature: 25, pressure: 1.0 },
  fan: { velocity: 0.08, direction: [1, 0], temperature: 25, pressure: 1.0 },
  heat_source: { velocity: 0, direction: [0, 0], temperature: 50, pressure: 1.0 },
};
