import pytest
import numpy as np
from simulation.thermal import ThermalSolver


class TestThermalSolver:
    def test_creation(self):
        solver = ThermalSolver(30, 30)
        assert solver.temperature.shape == (30, 30)
        np.testing.assert_allclose(solver.temperature, 25.0)

    def test_custom_ambient(self):
        solver = ThermalSolver(20, 20, ambient_temp=30.0)
        np.testing.assert_allclose(solver.temperature, 30.0)

    def test_add_heat_source(self):
        solver = ThermalSolver(30, 30)
        solver.add_heat_source(5, 10, 15, 50.0)
        assert solver.temperature[12, 5] == 50.0

    def test_add_cold_source(self):
        solver = ThermalSolver(30, 30)
        solver.add_cold_source(5, 10, 15, 10.0)
        assert solver.temperature[12, 5] == 10.0

    def test_set_obstacles(self):
        solver = ThermalSolver(20, 20)
        mask = np.zeros((20, 20), dtype=bool)
        mask[5:10, 5:10] = True
        solver.set_obstacles(mask)
        assert solver.obstacles[7, 7]
        assert not solver.obstacles[0, 0]

    def test_obstacle_temperature_reset_on_step(self):
        solver = ThermalSolver(20, 20)
        mask = np.zeros((20, 20), dtype=bool)
        mask[5, 5] = True
        solver.set_obstacles(mask)
        solver.temperature[5, 5] = 100.0
        ux = np.zeros((20, 20))
        uy = np.zeros((20, 20))
        solver.step(ux, uy)
        assert solver.temperature[5, 5] == 25.0

    def test_step_diffusion(self):
        solver = ThermalSolver(30, 30)
        solver.add_heat_source(15, 14, 16, 80.0)
        ux = np.zeros((30, 30))
        uy = np.zeros((30, 30))
        solver.step(ux, uy)
        center_temp = solver.temperature[15, 15]
        assert center_temp > 25.0

    def test_step_with_flow(self):
        solver = ThermalSolver(30, 30)
        solver.add_heat_source(10, 14, 16, 80.0)
        ux = np.full((30, 30), 0.01)
        uy = np.zeros((30, 30))
        for _ in range(5):
            solver.step(ux, uy)
        downstream_temp = solver.temperature[15, 12]
        assert downstream_temp > 25.0

    def test_temperature_clipping(self):
        solver = ThermalSolver(20, 20)
        solver.temperature[10, 10] = 500.0
        ux = np.zeros((20, 20))
        uy = np.zeros((20, 20))
        solver.step(ux, uy)
        assert np.max(solver.temperature) <= 200.0

    def test_boundary_conditions(self):
        solver = ThermalSolver(20, 20)
        solver.add_heat_source(10, 5, 15, 80.0)
        ux = np.zeros((20, 20))
        uy = np.zeros((20, 20))
        for _ in range(3):
            solver.step(ux, uy)
        assert solver.temperature[0, 10] == 25.0
        assert solver.temperature[-1, 10] == 25.0
        assert solver.temperature[10, 0] == 25.0
        assert solver.temperature[10, -1] == 25.0

    def test_get_state(self):
        solver = ThermalSolver(20, 20)
        solver.add_heat_source(10, 5, 10, 60.0)
        state = solver.get_state()
        assert "temperature" in state
        assert "min_temp" in state
        assert "max_temp" in state
        assert "avg_temp" in state
        assert state["max_temp"] >= 25.0

    def test_run(self):
        solver = ThermalSolver(20, 20)
        solver.add_heat_source(10, 8, 12, 70.0)
        ux = np.zeros((20, 20))
        uy = np.zeros((20, 20))
        result = solver.run(5, ux, uy)
        assert "temperature" in result

    def test_from_config(self):
        config = {
            "nx": 30,
            "ny": 30,
            "thermal_diffusivity": 0.02,
            "ambient_temperature": 22.0,
            "obstacles": [
                {"shape": "rectangle", "x": 5, "y": 5, "width": 3, "height": 3},
            ],
            "sources": [
                {"type": "heat_source", "x": 15, "y_start": 10, "y_end": 15, "temperature": 60},
                {"type": "ac", "x": 0, "y_start": 5, "y_end": 10, "temperature": 16},
            ],
        }
        solver = ThermalSolver.from_config(config)
        assert solver.alpha == 0.02
        assert solver.ambient_temp == 22.0
