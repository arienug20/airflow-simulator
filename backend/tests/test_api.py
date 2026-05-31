import pytest
from fastapi.testclient import TestClient
import main
from main import app


@pytest.fixture
def client():
    main.sim_state["lbm"] = None
    main.sim_state["thermal"] = None
    main.sim_state["config"] = None
    main.sim_state["running"] = False
    main.sim_state["step_count"] = 0
    return TestClient(app)


class TestAPI:
    def test_health(self, client):
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"

    def test_create_simulation(self, client):
        config = {
            "nx": 30,
            "ny": 30,
            "viscosity": 0.02,
            "thermal_diffusivity": 0.01,
            "ambient_temperature": 25.0,
            "obstacles": [],
            "sources": [],
            "steps_per_frame": 5,
        }
        response = client.post("/api/simulation/create", json=config)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "created"

    def test_step_without_init(self, client):
        response = client.post("/api/simulation/step?steps=1")
        assert response.status_code == 400

    def test_step_after_create(self, client):
        config = {"nx": 20, "ny": 20, "viscosity": 0.02,
                  "thermal_diffusivity": 0.01, "ambient_temperature": 25.0,
                  "obstacles": [], "sources": [], "steps_per_frame": 5}
        client.post("/api/simulation/create", json=config)
        response = client.post("/api/simulation/step?steps=5")
        assert response.status_code == 200
        data = response.json()
        assert "flow" in data
        assert "thermal" in data
        assert "analysis" in data

    def test_get_state(self, client):
        config = {"nx": 20, "ny": 20, "viscosity": 0.02,
                  "thermal_diffusivity": 0.01, "ambient_temperature": 25.0,
                  "obstacles": [], "sources": [], "steps_per_frame": 5}
        client.post("/api/simulation/create", json=config)
        response = client.get("/api/simulation/state")
        assert response.status_code == 200

    def test_save_and_load(self, client):
        config = {"nx": 20, "ny": 20, "viscosity": 0.02,
                  "thermal_diffusivity": 0.01, "ambient_temperature": 25.0,
                  "obstacles": [], "sources": [{"type": "ac", "x": 0,
                  "y_start": 5, "y_end": 10, "velocity": 0.1,
                  "direction": [1, 0], "temperature": 18, "pressure": 1.0}],
                  "steps_per_frame": 5}
        client.post("/api/simulation/create", json=config)

        save_resp = client.post("/api/file/save?name=test_project")
        assert save_resp.status_code == 200

        load_resp = client.get("/api/file/load/test_project")
        assert load_resp.status_code == 200
        data = load_resp.json()
        assert data["nx"] == 20

    def test_list_files(self, client):
        response = client.get("/api/file/list")
        assert response.status_code == 200
        assert "files" in response.json()

    def test_load_nonexistent(self, client):
        response = client.get("/api/file/load/nonexistent_xyz")
        assert response.status_code == 404

    def test_full_workflow(self, client):
        config = {
            "nx": 25, "ny": 25, "viscosity": 0.02,
            "thermal_diffusivity": 0.01, "ambient_temperature": 25.0,
            "obstacles": [{"shape": "rectangle", "x": 10, "y": 5, "width": 3, "height": 10}],
            "sources": [
                {"type": "ac", "x": 0, "y_start": 5, "y_end": 15,
                 "velocity": 0.05, "direction": [1, 0], "temperature": 18, "pressure": 1.0},
                {"type": "exhaust", "x": 24, "y_start": 5, "y_end": 15,
                 "velocity": 0, "direction": [0, 0], "temperature": 25, "pressure": 1.0},
            ],
            "steps_per_frame": 3,
        }
        create_resp = client.post("/api/simulation/create", json=config)
        assert create_resp.status_code == 200

        step_resp = client.post("/api/simulation/step?steps=3")
        assert step_resp.status_code == 200
        data = step_resp.json()
        assert data["step"] == 3
        assert "analysis" in data
        assert "statistics" in data["analysis"]
