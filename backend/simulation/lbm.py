import numpy as np
from typing import Optional, Tuple, Dict, Any, List


class LBMSimulation:
    D2Q9_VELOCITIES = np.array([
        [0, 0],
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
    ])

    D2Q9_WEIGHTS = np.array([
        4.0 / 9.0,
        1.0 / 9.0,
        1.0 / 9.0,
        1.0 / 9.0,
        1.0 / 9.0,
        1.0 / 36.0,
        1.0 / 36.0,
        1.0 / 36.0,
        1.0 / 36.0,
    ])

    OPPOSITE = np.array([0, 3, 4, 1, 2, 7, 8, 5, 6])

    def __init__(self, nx: int, ny: int, viscosity: float = 0.02, tau: Optional[float] = None):
        self.nx = nx
        self.ny = ny
        self.viscosity = viscosity
        self.tau = tau if tau is not None else 3.0 * viscosity + 0.5
        self.omega = 1.0 / self.tau

        self.f = np.zeros((9, ny, nx))
        self.feq = np.zeros((9, ny, nx))
        self.rho = np.ones((ny, nx))
        self.ux = np.zeros((ny, nx))
        self.uy = np.zeros((ny, nx))
        self.speed = np.zeros((ny, nx))

        self.obstacles = np.zeros((ny, nx), dtype=bool)

        self._equilibrium()
        self.f[:] = self.feq[:]

    def _equilibrium(self):
        usq = self.ux ** 2 + self.uy ** 2
        for i in range(9):
            cu = (self.D2Q9_VELOCITIES[i, 0] * self.ux +
                  self.D2Q9_VELOCITIES[i, 1] * self.uy)
            self.feq[i] = self.D2Q9_WEIGHTS[i] * self.rho * (
                1.0 + 3.0 * cu + 4.5 * cu ** 2 - 1.5 * usq
            )

    def set_obstacle(self, mask: np.ndarray):
        if mask.shape == (self.ny, self.nx):
            self.obstacles = mask.copy()

    def add_rectangle_obstacle(self, x: int, y: int, w: int, h: int):
        x0, x1 = max(0, x), min(self.nx, x + w)
        y0, y1 = max(0, y), min(self.ny, y + h)
        self.obstacles[y0:y1, x0:x1] = True

    def add_circle_obstacle(self, cx: int, cy: int, radius: int):
        yy, xx = np.ogrid[:self.ny, :self.nx]
        dist_sq = (xx - cx) ** 2 + (yy - cy) ** 2
        self.obstacles[dist_sq <= radius ** 2] = True

    def apply_inlet(self, x: int, y_start: int, y_end: int,
                    velocity: float, direction: Tuple[float, float] = (1.0, 0.0)):
        norm = np.sqrt(direction[0] ** 2 + direction[1] ** 2)
        if norm == 0:
            return
        dx, dy = direction[0] / norm, direction[1] / norm
        y0 = max(0, y_start)
        y1 = min(self.ny, y_end)
        for y in range(y0, y1):
            if not self.obstacles[y, x]:
                self.ux[y, x] = velocity * dx
                self.uy[y, x] = velocity * dy
                self.rho[y, x] = 1.0

    def apply_outlet(self, x: int, y_start: int, y_end: int, pressure: float = 1.0):
        y0 = max(0, y_start)
        y1 = min(self.ny, y_end)
        for y in range(y0, y1):
            if not self.obstacles[y, x]:
                self.rho[y, x] = pressure

    def step(self):
        self._equilibrium()
        self.f += self.omega * (self.feq - self.f)

        f_temp = self.f.copy()
        for i in range(9):
            vx = self.D2Q9_VELOCITIES[i, 0]
            vy = self.D2Q9_VELOCITIES[i, 1]
            self.f[i] = np.roll(np.roll(f_temp[i], vy, axis=0), vx, axis=1)

        for i in range(9):
            self.f[i][self.obstacles] = f_temp[self.OPPOSITE[i]][self.obstacles]

        self._bounce_back_walls()

        self._compute_macroscopic()

    def _bounce_back_walls(self):
        f_temp = self.f.copy()
        self.f[1, :, 0] = f_temp[3, :, 0]
        self.f[3, :, -1] = f_temp[1, :, -1]
        self.f[2, 0, :] = f_temp[4, 0, :]
        self.f[4, -1, :] = f_temp[2, -1, :]
        self.f[5, 0, 0] = f_temp[7, 0, 0]
        self.f[6, 0, -1] = f_temp[8, 0, -1]
        self.f[7, -1, -1] = f_temp[5, -1, -1]
        self.f[8, -1, 0] = f_temp[6, -1, 0]

    def _compute_macroscopic(self):
        self.rho = np.sum(self.f, axis=0)
        self.rho = np.maximum(self.rho, 1e-10)
        self.ux = np.sum(self.f * self.D2Q9_VELOCITIES[:, 0].reshape(9, 1, 1), axis=0) / self.rho
        self.uy = np.sum(self.f * self.D2Q9_VELOCITIES[:, 1].reshape(9, 1, 1), axis=0) / self.rho
        self.ux[self.obstacles] = 0.0
        self.uy[self.obstacles] = 0.0
        self.speed = np.sqrt(self.ux ** 2 + self.uy ** 2)

    def run(self, steps: int) -> Dict[str, Any]:
        for _ in range(steps):
            self.step()
        return self.get_state()

    def get_state(self) -> Dict[str, Any]:
        return {
            "rho": self.rho.tolist(),
            "ux": self.ux.tolist(),
            "uy": self.uy.tolist(),
            "speed": self.speed.tolist(),
            "obstacles": self.obstacles.tolist(),
            "nx": self.nx,
            "ny": self.ny,
        }

    @classmethod
    def from_config(cls, config: Dict[str, Any]) -> "LBMSimulation":
        nx = config.get("nx", 100)
        ny = config.get("ny", 100)
        viscosity = config.get("viscosity", 0.02)
        tau = config.get("tau", None)
        sim = cls(nx, ny, viscosity, tau)

        for obs in config.get("obstacles", []):
            shape = obs.get("shape", "rectangle")
            if shape == "rectangle":
                sim.add_rectangle_obstacle(
                    obs["x"], obs["y"], obs["width"], obs["height"]
                )
            elif shape == "circle":
                sim.add_circle_obstacle(
                    obs["cx"], obs["cy"], obs["radius"]
                )

        for source in config.get("sources", []):
            stype = source.get("type", "inlet")
            if stype in ("ac", "fan", "inlet"):
                sim.apply_inlet(
                    source["x"], source["y_start"], source["y_end"],
                    source.get("velocity", 0.1),
                    tuple(source.get("direction", [1.0, 0.0]))
                )
            elif stype in ("exhaust", "outlet"):
                sim.apply_outlet(
                    source["x"], source["y_start"], source["y_end"],
                    source.get("pressure", 1.0)
                )

        return sim
