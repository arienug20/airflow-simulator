# AirFlow Room Simulator 2D MVP

A 2D room airflow simulator using **Lattice Boltzmann Method (LBM) D2Q9** for fluid dynamics and **coupled advection-diffusion** for thermal distribution.

## Architecture

```
airflow-simulator/
├── backend/                    # Python FastAPI backend
│   ├── main.py                 # FastAPI app + WebSocket endpoint
│   ├── requirements.txt        # Python dependencies
│   ├── simulation/             # CFD engine
│   │   ├── lbm.py             # LBM D2Q9 velocity field solver
│   │   ├── thermal.py         # Advection-diffusion thermal solver
│   │   └── analysis.py        # Problem detection (dead zones, hot/cold spots)
│   └── tests/                  # Backend unit tests
├── frontend/                   # React + TypeScript + Vite
│   ├── src/
│   │   ├── components/        # UI components (Canvas, Toolbar, Panels)
│   │   ├── stores/            # Zustand state management
│   │   ├── types/             # TypeScript type definitions
│   │   ├── utils/             # API client, colormap utilities
│   │   └── __tests__/         # Frontend unit tests
│   └── package.json
├── README.md
└── run.sh                      # Quick start script
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, FastAPI, NumPy, SciPy |
| CFD Engine | Lattice Boltzmann Method (D2Q9) |
| Thermal | Coupled advection-diffusion equation |
| Frontend | React 18, TypeScript, Vite, Zustand |
| Visualization | HTML5 Canvas (heatmap + vector field) |

## Features

1. **Room Editor** - Configure room dimensions and grid resolution
2. **Source Placement** - AC units, exhaust vents, fans, heat sources
3. **Obstacle Placement** - Rectangles and circles with presets (desk, pillar, partition, etc.)
4. **LBM Simulation** - D2Q9 lattice Boltzmann velocity field computation
5. **Thermal Simulation** - Advection-diffusion temperature distribution
6. **Heatmap Visualization** - Temperature and speed colormaps
7. **Vector Field** - Velocity direction arrows overlay
8. **Statistics Panel** - Real-time flow and thermal statistics
9. **Problem Detection** - Dead zones, hot spots, cold spots, draft risk
10. **File Management** - Save, load, import, export project configurations
11. **WebSocket Streaming** - Real-time simulation via WebSocket

## Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Running

### Quick Start

```bash
chmod +x run.sh
./run.sh
```

### Manual Start

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
python main.py
# Server runs at http://localhost:8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# App runs at http://localhost:3000
```

Open http://localhost:3000 in your browser.

## Usage

1. **Configure room** - Set grid dimensions, viscosity, ambient temperature in the right panel
2. **Place obstacles** - Click "+ Rect" or "+ Circle" in toolbar, then click & drag on canvas
3. **Place sources** - Click "+ AC", "+ Fan", "+ Heat", etc. then click & drag on canvas
4. **Or use presets** - Click preset buttons in the Properties panel (Desk, Pillar, etc.)
5. **Initialize** - Click "Init" to create the simulation with current layout
6. **Run** - Click "▶ Run" for real-time streaming, or "Step" for single-step
7. **Analyze** - Check statistics panel and problem detections at the bottom
8. **Visualize** - Toggle between Temperature/Speed/Combined views, toggle vectors

## Running Tests

### Backend Tests
```bash
cd backend
source venv/bin/activate
pytest tests/ -v
```

### Frontend Tests
```bash
cd frontend
npm test
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/simulation/create` | Create simulation with config |
| POST | `/api/simulation/step?steps=N` | Advance simulation N steps |
| GET | `/api/simulation/state` | Get current simulation state |
| WS | `/ws/simulation` | WebSocket streaming endpoint |
| POST | `/api/file/save?name=X` | Save project configuration |
| GET | `/api/file/load/X` | Load project configuration |
| GET | `/api/file/list` | List saved projects |
| POST | `/api/file/upload` | Upload JSON config file |

## License

MIT
