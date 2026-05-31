import numpy as np
from typing import Dict, Any, List, Tuple


def analyze_room(ux: np.ndarray, uy: np.ndarray, speed: np.ndarray,
                 temperature: np.ndarray, obstacles: np.ndarray,
                 speed_threshold: float = 0.005,
                 temp_hot: float = 30.0,
                 temp_cold: float = 20.0) -> Dict[str, Any]:
    ny, nx = speed.shape
    fluid_mask = ~obstacles
    fluid_count = int(np.sum(fluid_mask))

    if fluid_count == 0:
        return {
            "statistics": _empty_stats(),
            "problems": [],
            "dead_zones": [],
            "hot_spots": [],
            "cold_spots": [],
        }

    avg_speed = float(np.mean(speed[fluid_mask]))
    max_speed = float(np.max(speed[fluid_mask]))
    min_speed = float(np.min(speed[fluid_mask]))
    avg_temp = float(np.mean(temperature[fluid_mask]))
    max_temp = float(np.max(temperature[fluid_mask]))
    min_temp = float(np.min(temperature[fluid_mask]))
    avg_velocity_x = float(np.mean(ux[fluid_mask]))
    avg_velocity_y = float(np.mean(uy[fluid_mask]))

    dead_zone_mask = (speed < speed_threshold) & fluid_mask
    dead_zone_pct = float(np.sum(dead_zone_mask)) / fluid_count * 100.0

    hot_mask = (temperature > temp_hot) & fluid_mask
    hot_pct = float(np.sum(hot_mask)) / fluid_count * 100.0

    cold_mask = (temperature < temp_cold) & fluid_mask
    cold_pct = float(np.sum(cold_mask)) / fluid_count * 100.0

    dead_zones = _find_clusters(dead_zone_mask, "dead_zone")
    hot_spots = _find_clusters(hot_mask, "hot_spot")
    cold_spots = _find_clusters(cold_mask, "cold_spot")

    problems: List[Dict[str, Any]] = []
    if dead_zone_pct > 20:
        problems.append({
            "type": "poor_ventilation",
            "severity": "high" if dead_zone_pct > 40 else "medium",
            "description": f"{dead_zone_pct:.1f}% of room has stagnant air",
            "affected_area_pct": dead_zone_pct,
        })
    if hot_pct > 15:
        problems.append({
            "type": "overheating",
            "severity": "high" if hot_pct > 30 else "medium",
            "description": f"{hot_pct:.1f}% of room exceeds {temp_hot}°C",
            "affected_area_pct": hot_pct,
        })
    if cold_pct > 15:
        problems.append({
            "type": "overcooling",
            "severity": "high" if cold_pct > 30 else "medium",
            "description": f"{cold_pct:.1f}% of room below {temp_cold}°C",
            "affected_area_pct": cold_pct,
        })
    if max_speed > 0.3:
        problems.append({
            "type": "draft_risk",
            "severity": "medium",
            "description": f"Max airspeed {max_speed:.3f} may cause discomfort",
            "max_speed": max_speed,
        })

    return {
        "statistics": {
            "avg_speed": avg_speed,
            "max_speed": max_speed,
            "min_speed": min_speed,
            "avg_temperature": avg_temp,
            "max_temperature": max_temp,
            "min_temperature": min_temp,
            "avg_velocity_x": avg_velocity_x,
            "avg_velocity_y": avg_velocity_y,
            "dead_zone_pct": dead_zone_pct,
            "hot_zone_pct": hot_pct,
            "cold_zone_pct": cold_pct,
            "fluid_cells": fluid_count,
        },
        "problems": problems,
        "dead_zones": dead_zones,
        "hot_spots": hot_spots,
        "cold_spots": cold_spots,
    }


def _find_clusters(mask: np.ndarray, label: str) -> List[Dict[str, Any]]:
    from scipy import ndimage
    labeled, num_features = ndimage.label(mask)
    clusters = []
    for i in range(1, num_features + 1):
        positions = np.argwhere(labeled == i)
        if len(positions) == 0:
            continue
        cy = float(np.mean(positions[:, 0]))
        cx = float(np.mean(positions[:, 1]))
        area = len(positions)
        clusters.append({
            "type": label,
            "center_x": cx,
            "center_y": cy,
            "area": area,
        })
    clusters.sort(key=lambda c: c["area"], reverse=True)
    return clusters[:10]


def _empty_stats() -> Dict[str, float]:
    return {
        "avg_speed": 0.0,
        "max_speed": 0.0,
        "min_speed": 0.0,
        "avg_temperature": 25.0,
        "max_temperature": 25.0,
        "min_temperature": 25.0,
        "avg_velocity_x": 0.0,
        "avg_velocity_y": 0.0,
        "dead_zone_pct": 0.0,
        "hot_zone_pct": 0.0,
        "cold_zone_pct": 0.0,
        "fluid_cells": 0,
    }
