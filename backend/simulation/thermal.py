import numpy as np
from typing import Dict, Any, Optional


class ThermalSolver:
    def __init__(self, nx: int, ny: int,
                 thermal_diffusivity: float = 0.01,
                 ambient_temp: float = 25.0):
        self.nx = nx
        self.ny = ny
        self.alpha = thermal_diffusivity
        self.ambient_temp = ambient_temp
        self.temperature = np.full((ny, nx), ambient_temp, dtype=np.float64)
        self.obstacles = np.zeros((ny, nx), dtype=bool)

    def set_obstacles(self, obstacles: np.ndarray):
        if obstacles.shape == (self.ny, self.nx):
            self.obstacles = obstacles.copy()
            self.temperature[self.obstacles] = self.ambient_temp

    def add_heat_source(self, x: int, y_start: int, y_end: int,
                        temperature: float):
        y0, y1 = max(0, y_start), min(self.ny, y_end)
        for y in range(y0, y1):
            if 0 <= x < self.nx and not self.obstacles[y, x]:
                self.temperature[y, x] = temperature

    def add_cold_source(self, x: int, y_start: int, y_end: int,
                        temperature: float):
        self.add_heat_source(x, y_start, y_end, temperature)

    def step(self, ux: np.ndarray, uy: np.ndarray, dt: float = 1.0):
        T = self.temperature.copy()
        T_padded = np.pad(T, 1, mode="edge")

        laplacian = (
            T_padded[1:-1, 2:] + T_padded[1:-1, :-2] +
            T_padded[2:, 1:-1] + T_padded[:-2, 1:-1] -
            4.0 * T_padded[1:-1, 1:-1]
        )

        dTdx = np.zeros_like(T)
        dTdy = np.zeros_like(T)
        dTdx[:, 1:-1] = (T[:, 2:] - T[:, :-2]) / 2.0
        dTdy[1:-1, :] = (T[2:, :] - T[:-2, :]) / 2.0

        self.temperature = T + dt * (
            self.alpha * laplacian - ux * dTdx - uy * dTdy
        )

        self.temperature[self.obstacles] = self.ambient_temp
        self.temperature = np.clip(self.temperature, -50.0, 200.0)
        self.temperature[0, :] = self.ambient_temp
        self.temperature[-1, :] = self.ambient_temp
        self.temperature[:, 0] = self.ambient_temp
        self.temperature[:, -1] = self.ambient_temp

    def run(self, steps: int, ux: np.ndarray, uy: np.ndarray,
            dt: float = 1.0) -> Dict[str, Any]:
        for _ in range(steps):
            self.step(ux, uy, dt)
        return self.get_state()

    def get_state(self) -> Dict[str, Any]:
        return {
            "temperature": self.temperature.tolist(),
            "min_temp": float(np.min(self.temperature[~self.obstacles])) if np.any(~self.obstacles) else self.ambient_temp,
            "max_temp": float(np.max(self.temperature[~self.obstacles])) if np.any(~self.obstacles) else self.ambient_temp,
            "avg_temp": float(np.mean(self.temperature[~self.obstacles])) if np.any(~self.obstacles) else self.ambient_temp,
        }

    def apply_sources(self, sources: list):
        for source in sources:
            stype = source.get("type", "")
            x = source.get("x", 0)
            y_start = source.get("y_start", 0)
            y_end = source.get("y_end", self.ny)
            if stype == "heat_source":
                temp = source.get("temperature", 50.0)
                self.add_heat_source(x, y_start, y_end, temp)
            elif stype == "ac":
                temp = source.get("temperature", 18.0)
                self.add_cold_source(x, y_start, y_end, temp)

    @classmethod
    def from_config(cls, config: Dict[str, Any]) -> "ThermalSolver":
        nx = config.get("nx", 100)
        ny = config.get("ny", 100)
        alpha = config.get("thermal_diffusivity", 0.01)
        ambient = config.get("ambient_temperature", 25.0)
        solver = cls(nx, ny, alpha, ambient)

        obstacles = np.zeros((ny, nx), dtype=bool)
        for obs in config.get("obstacles", []):
            shape = obs.get("shape", "rectangle")
            if shape == "rectangle":
                x0, x1 = max(0, obs["x"]), min(nx, obs["x"] + obs["width"])
                y0, y1 = max(0, obs["y"]), min(ny, obs["y"] + obs["height"])
                obstacles[y0:y1, x0:x1] = True
            elif shape == "circle":
                yy, xx = np.ogrid[:ny, :nx]
                dist_sq = (xx - obs["cx"]) ** 2 + (yy - obs["cy"]) ** 2
                obstacles[dist_sq <= obs["radius"] ** 2] = True
        solver.set_obstacles(obstacles)
        solver.apply_sources(config.get("sources", []))
        return solver
