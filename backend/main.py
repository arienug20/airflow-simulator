import json
import os
import asyncio
from typing import Dict, Any, Optional, List
from contextlib import asynccontextmanager

import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from simulation import LBMSimulation, ThermalSolver, analyze_room


class SimulationConfig(BaseModel):
    nx: int = 100
    ny: int = 100
    viscosity: float = 0.02
    tau: Optional[float] = None
    thermal_diffusivity: float = 0.01
    ambient_temperature: float = 25.0
    obstacles: List[Dict[str, Any]] = []
    sources: List[Dict[str, Any]] = []
    steps_per_frame: int = 10


class RoomConfig(BaseModel):
    width: float = 10.0
    height: float = 10.0
    resolution: int = 100


sim_state: Dict[str, Any] = {
    "lbm": None,
    "thermal": None,
    "config": None,
    "running": False,
    "step_count": 0,
}

SAVE_DIR = os.path.join(os.path.dirname(__file__), "saves")
os.makedirs(SAVE_DIR, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    sim_state["running"] = False


app = FastAPI(title="AirFlow Room Simulator API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "running": sim_state["running"], "steps": sim_state["step_count"]}


@app.post("/api/simulation/create")
async def create_simulation(config: SimulationConfig):
    sim_state["config"] = config.model_dump()
    sim_state["lbm"] = LBMSimulation.from_config(config.model_dump())
    sim_state["thermal"] = ThermalSolver.from_config(config.model_dump())
    sim_state["step_count"] = 0
    return {"status": "created", "nx": config.nx, "ny": config.ny}


@app.post("/api/simulation/step")
async def step_simulation(steps: int = 1):
    lbm = sim_state.get("lbm")
    thermal = sim_state.get("thermal")
    if lbm is None or thermal is None:
        raise HTTPException(status_code=400, detail="No simulation initialized")

    result = lbm.run(steps)
    thermal.step(lbm.ux, lbm.uy, dt=1.0)
    thermal_result = thermal.get_state()
    sim_state["step_count"] += steps

    ux = np.array(result["ux"])
    uy = np.array(result["uy"])
    speed = np.array(result["speed"])
    temp = np.array(thermal_result["temperature"])
    obstacles = np.array(result["obstacles"])
    analysis = analyze_room(ux, uy, speed, temp, obstacles)

    return {
        "step": sim_state["step_count"],
        "flow": {
            "speed": result["speed"],
            "ux": result["ux"],
            "uy": result["uy"],
        },
        "thermal": thermal_result,
        "analysis": analysis,
    }


@app.get("/api/simulation/state")
async def get_state():
    lbm = sim_state.get("lbm")
    thermal = sim_state.get("thermal")
    if lbm is None or thermal is None:
        raise HTTPException(status_code=400, detail="No simulation initialized")

    flow_state = lbm.get_state()
    thermal_state = thermal.get_state()

    ux = np.array(flow_state["ux"])
    uy = np.array(flow_state["uy"])
    speed = np.array(flow_state["speed"])
    temp = np.array(thermal_state["temperature"])
    obstacles = np.array(flow_state["obstacles"])
    analysis = analyze_room(ux, uy, speed, temp, obstacles)

    return {
        "step": sim_state["step_count"],
        "flow": {
            "speed": flow_state["speed"],
            "ux": flow_state["ux"],
            "uy": flow_state["uy"],
            "obstacles": flow_state["obstacles"],
        },
        "thermal": thermal_state,
        "analysis": analysis,
    }


@app.websocket("/ws/simulation")
async def websocket_simulation(websocket: WebSocket):
    await websocket.accept()
    sim_state["running"] = True

    try:
        while sim_state["running"]:
            data = await websocket.receive_text()
            msg = json.loads(data)

            if msg.get("action") == "stop":
                sim_state["running"] = False
                await websocket.send_json({"action": "stopped"})
                break

            steps = msg.get("steps", 10)
            lbm = sim_state.get("lbm")
            thermal = sim_state.get("thermal")

            if lbm is None or thermal is None:
                await websocket.send_json({"error": "No simulation initialized"})
                continue

            result = lbm.run(steps)
            thermal.step(lbm.ux, lbm.uy, dt=1.0)
            thermal_result = thermal.get_state()
            sim_state["step_count"] += steps

            ux = np.array(result["ux"])
            uy = np.array(result["uy"])
            speed = np.array(result["speed"])
            temp = np.array(thermal_result["temperature"])
            obstacles = np.array(result["obstacles"])
            analysis = analyze_room(ux, uy, speed, temp, obstacles)

            response = {
                "action": "frame",
                "step": sim_state["step_count"],
                "flow": {
                    "speed": _downsample(speed, 4).tolist(),
                    "ux": _downsample(ux, 8).tolist(),
                    "uy": _downsample(uy, 8).tolist(),
                },
                "thermal": {
                    "temperature": _downsample(temp, 4).tolist(),
                    "min_temp": thermal_result["min_temp"],
                    "max_temp": thermal_result["max_temp"],
                    "avg_temp": thermal_result["avg_temp"],
                },
                "analysis": analysis,
            }
            await websocket.send_json(response)

    except WebSocketDisconnect:
        sim_state["running"] = False
    except Exception as e:
        sim_state["running"] = False
        try:
            await websocket.send_json({"error": str(e)})
        except Exception:
            pass


def _downsample(arr: np.ndarray, factor: int) -> np.ndarray:
    if factor <= 1:
        return arr
    ny, nx = arr.shape
    new_ny = ny // factor
    new_nx = nx // factor
    if new_ny == 0 or new_nx == 0:
        return arr
    return arr[:new_ny * factor, :new_nx * factor].reshape(
        new_ny, factor, new_nx, factor
    ).mean(axis=(1, 3))


@app.post("/api/file/save")
async def save_file(name: str = "untitled", config: Optional[SimulationConfig] = None):
    if config is None:
        config_data = sim_state.get("config")
        if config_data is None:
            raise HTTPException(status_code=400, detail="No simulation to save")
    else:
        config_data = config.model_dump()

    filepath = os.path.join(SAVE_DIR, f"{name}.json")
    with open(filepath, "w") as f:
        json.dump(config_data, f, indent=2)
    return {"status": "saved", "path": filepath}


@app.get("/api/file/load/{name}")
async def load_file(name: str):
    filepath = os.path.join(SAVE_DIR, f"{name}.json")
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="File not found")
    with open(filepath, "r") as f:
        config_data = json.load(f)
    return config_data


@app.get("/api/file/list")
async def list_files():
    files = []
    for fname in os.listdir(SAVE_DIR):
        if fname.endswith(".json"):
            files.append(fname[:-5])
    return {"files": files}


@app.post("/api/file/upload")
async def upload_file(file: UploadFile = File(...)):
    if not file.filename.endswith(".json"):
        raise HTTPException(status_code=400, detail="Only JSON files accepted")
    content = await file.read()
    try:
        config_data = json.loads(content)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON")

    filepath = os.path.join(SAVE_DIR, file.filename)
    with open(filepath, "w") as f:
        json.dump(config_data, f, indent=2)
    return {"status": "uploaded", "filename": file.filename}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
