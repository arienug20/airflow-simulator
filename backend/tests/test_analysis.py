import pytest
import numpy as np
from simulation.analysis import analyze_room


class TestAnalysis:
    def test_empty_room(self):
        ny, nx = 30, 30
        ux = np.zeros((ny, nx))
        uy = np.zeros((ny, nx))
        speed = np.zeros((ny, nx))
        temp = np.full((ny, nx), 25.0)
        obstacles = np.zeros((ny, nx), dtype=bool)

        result = analyze_room(ux, uy, speed, temp, obstacles)
        assert "statistics" in result
        assert "problems" in result
        assert result["statistics"]["avg_temperature"] == 25.0

    def test_hot_spot_detection(self):
        ny, nx = 40, 40
        ux = np.full((ny, nx), 0.01)
        uy = np.zeros((ny, nx))
        speed = np.sqrt(ux ** 2 + uy ** 2)
        temp = np.full((ny, nx), 25.0)
        temp[15:25, 15:25] = 40.0
        obstacles = np.zeros((ny, nx), dtype=bool)

        result = analyze_room(ux, uy, speed, temp, obstacles)
        assert result["statistics"]["max_temperature"] == 40.0
        assert len(result["hot_spots"]) > 0

    def test_dead_zone_detection(self):
        ny, nx = 40, 40
        ux = np.zeros((ny, nx))
        uy = np.zeros((ny, nx))
        speed = np.zeros((ny, nx))
        temp = np.full((ny, nx), 25.0)
        obstacles = np.zeros((ny, nx), dtype=bool)

        result = analyze_room(ux, uy, speed, temp, obstacles)
        assert result["statistics"]["dead_zone_pct"] == 100.0
        assert any(p["type"] == "poor_ventilation" for p in result["problems"])

    def test_with_obstacles(self):
        ny, nx = 30, 30
        ux = np.full((ny, nx), 0.01)
        uy = np.zeros((ny, nx))
        speed = np.sqrt(ux ** 2 + uy ** 2)
        temp = np.full((ny, nx), 25.0)
        obstacles = np.zeros((ny, nx), dtype=bool)
        obstacles[10:20, 10:20] = True

        result = analyze_room(ux, uy, speed, temp, obstacles)
        fluid_cells = result["statistics"]["fluid_cells"]
        assert fluid_cells < nx * ny

    def test_problem_severity(self):
        ny, nx = 50, 50
        ux = np.zeros((ny, nx))
        uy = np.zeros((ny, nx))
        speed = np.zeros((ny, nx))
        temp = np.full((ny, nx), 25.0)
        obstacles = np.zeros((ny, nx), dtype=bool)

        result = analyze_room(ux, uy, speed, temp, obstacles)
        for p in result["problems"]:
            assert p["severity"] in ("low", "medium", "high")
            assert "description" in p

    def test_all_obstacles(self):
        ny, nx = 10, 10
        obstacles = np.ones((ny, nx), dtype=bool)
        ux = np.zeros((ny, nx))
        uy = np.zeros((ny, nx))
        speed = np.zeros((ny, nx))
        temp = np.full((ny, nx), 25.0)

        result = analyze_room(ux, uy, speed, temp, obstacles)
        assert result["statistics"]["fluid_cells"] == 0
        assert len(result["problems"]) == 0
