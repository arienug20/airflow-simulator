import pytest
import numpy as np
from simulation.lbm import LBMSimulation


class TestLBMSimulation:
    def test_creation(self):
        sim = LBMSimulation(50, 50)
        assert sim.nx == 50
        assert sim.ny == 50
        assert sim.rho.shape == (50, 50)
        assert sim.ux.shape == (50, 50)
        assert sim.uy.shape == (50, 50)
        assert sim.f.shape == (9, 50, 50)

    def test_initial_density(self):
        sim = LBMSimulation(30, 30)
        np.testing.assert_allclose(sim.rho, 1.0)

    def test_initial_velocity_zero(self):
        sim = LBMSimulation(30, 30)
        np.testing.assert_allclose(sim.ux, 0.0)
        np.testing.assert_allclose(sim.uy, 0.0)

    def test_add_rectangle_obstacle(self):
        sim = LBMSimulation(50, 50)
        sim.add_rectangle_obstacle(10, 10, 5, 5)
        assert sim.obstacles[10:15, 10:15].all()
        assert not sim.obstacles[0, 0]

    def test_add_circle_obstacle(self):
        sim = LBMSimulation(50, 50)
        sim.add_circle_obstacle(25, 25, 5)
        assert sim.obstacles[25, 25]
        assert not sim.obstacles[0, 0]

    def test_obstacle_bounds_clamping(self):
        sim = LBMSimulation(20, 20)
        sim.add_rectangle_obstacle(-5, -5, 10, 10)
        assert sim.obstacles[0:5, 0:5].all()

    def test_single_step_conserves_mass(self):
        sim = LBMSimulation(30, 30)
        initial_mass = np.sum(sim.rho)
        sim.step()
        final_mass = np.sum(sim.rho)
        np.testing.assert_allclose(initial_mass, final_mass, rtol=1e-6)

    def test_step_with_obstacle(self):
        sim = LBMSimulation(40, 40)
        sim.add_rectangle_obstacle(15, 10, 5, 20)
        sim.apply_inlet(0, 10, 30, 0.05)
        sim.step()
        assert sim.speed.shape == (40, 40)
        assert not np.any(np.isnan(sim.rho))

    def test_apply_inlet(self):
        sim = LBMSimulation(30, 30)
        sim.apply_inlet(0, 5, 15, 0.1)
        assert sim.ux[10, 0] > 0

    def test_apply_outlet(self):
        sim = LBMSimulation(30, 30)
        sim.apply_outlet(29, 5, 15, 1.0)
        assert sim.rho[10, 29] == 1.0

    def test_run_multiple_steps(self):
        sim = LBMSimulation(30, 30)
        result = sim.run(5)
        assert "rho" in result
        assert "ux" in result
        assert "speed" in result
        assert "obstacles" in result

    def test_from_config(self):
        config = {
            "nx": 40,
            "ny": 40,
            "viscosity": 0.03,
            "obstacles": [
                {"shape": "rectangle", "x": 10, "y": 10, "width": 5, "height": 5},
                {"shape": "circle", "cx": 25, "cy": 25, "radius": 4},
            ],
            "sources": [
                {"type": "ac", "x": 0, "y_start": 10, "y_end": 20, "velocity": 0.05},
                {"type": "exhaust", "x": 39, "y_start": 10, "y_end": 20},
            ],
        }
        sim = LBMSimulation.from_config(config)
        assert sim.nx == 40
        assert sim.obstacles[12, 12]
        assert sim.obstacles[25, 25]

    def test_equilibrium_weights_sum(self):
        assert abs(sum(LBMSimulation.D2Q9_WEIGHTS) - 1.0) < 1e-10

    def test_opposite_directions(self):
        opp = LBMSimulation.OPPOSITE
        for i in range(9):
            assert opp[opp[i]] == i

    def test_velocity_magnitude_bounded(self):
        sim = LBMSimulation(30, 30)
        sim.apply_inlet(0, 0, 30, 0.1)
        for _ in range(20):
            sim.step()
        assert np.all(sim.speed < 1.0)
