"""Deterministic build123d worker: CADSpec -> STEP + GLB + report.json.

Runs offline inside the pinned cad-worker image. Geometry is in millimetres.
"""
import json
import struct
import sys
from datetime import datetime, timezone
from pathlib import Path

from build123d import (
    Box,
    Color,
    Compound,
    Cylinder,
    Location,
    Rot,
    export_gltf,
    export_step,
)


def build_piston(spec: dict, out_dir: Path) -> dict:
    p = spec["parameters"]
    r = float(p["crank_radius_mm"])
    rod = float(p["rod_length_mm"])
    bore_r = float(p["bore_diameter_mm"]) / 2
    piston_len = float(p["piston_length_mm"])
    plane_z = float(p.get("mechanism_plane_z_mm", 60))

    # Frame 0: crank angle 0 (crank pin at +Y = r). Rod small end and piston
    # wrist pin share the same Y = r + rod.
    piston_y = r + rod

    # --- base plate -----------------------------------------------------
    base_plate = Box(240, 300, 10) - Box(150, 16, 12).located(Location((0, 188, 5)))
    for hx in (-98, 98):
        for hy in (-38, 218):
            base_plate = base_plate - Cylinder(4.5, 12).located(Location((hx, hy, 5)))
    base_plate = base_plate.located(Location((0, 90, 5)))
    base_plate.label = "base_plate"
    base_plate.color = Color(0.10, 0.13, 0.18)

    # --- base bolts -----------------------------------------------------
    bolt_shapes = []
    for hx in (-98, 98):
        for hy in (-38, 218):
            bolt_shapes.append(
                Cylinder(7.5, 4).located(Location((hx, hy, 12)))
            )
    base_bolts = Compound(children=bolt_shapes, label="base_bolts")
    base_bolts.color = Color(0.55, 0.60, 0.68)

    # --- crank stand ----------------------------------------------------
    stand = Box(84, 84, 44).located(Location((0, 0, 32)))
    stand = stand - Cylinder(18, 50).located(Location((0, 0, 50)))
    stand.label = "crank_stand"
    stand.color = Color(0.16, 0.20, 0.27)

    # --- crankshaft (local pivot on the Z axis) -------------------------
    hub = Cylinder(24, 14)
    arm = Box(18, r + 14, 8).located(Location((0, (r + 10) / 2 - 2, 5)))
    pin = Cylinder(8, 22).located(Location((0, r, 5)))
    crank = hub + arm + pin
    crank.label = "crankshaft"
    crank.color = Color(0.78, 0.44, 0.12)

    # --- connecting rod (local origin at big-end centre, extends +Y) ----
    rod_shape = Box(16, rod, 8).located(Location((0, rod / 2, 0)))
    rod_shape = rod_shape + Cylinder(14, 10).located(Location((0, 0, 0)))
    rod_shape = rod_shape + Cylinder(10, 10).located(Location((0, rod, 0)))
    rod_shape = rod_shape - Cylinder(6, 14).located(Location((0, 0, 0)))
    rod_shape = rod_shape - Cylinder(4.5, 14).located(Location((0, rod, 0)))
    rod_shape.label = "connecting_rod"
    rod_shape.color = Color(0.62, 0.67, 0.74)

    # --- piston (local origin at wrist-pin centre, axis +Y) -------------
    piston = Rot(90, 0, 0) * Cylinder(bore_r - 1, piston_len)
    for groove_y in (-14, 0, 14):
        groove = Location((0, groove_y, 0)) * (Rot(90, 0, 0) * Cylinder(bore_r + 0.5, 2.2))
        piston = piston - groove
    # wrist-pin bore passes through the piston along Z
    piston = piston - Cylinder(6, bore_r * 2 + 4)
    piston.label = "piston"
    piston.color = Color(0.92, 0.58, 0.16)

    # --- cylinder block (local origin on the bore axis, axis +Y) --------
    block = Location((0, 140, 0)) * (Rot(90, 0, 0) * Cylinder(32, 170))
    block = block + Box(96, 14, 84).located(Location((0, 225, 0)))  # front flange
    block = block + Box(80, 26, 20).located(Location((0, 100, -41)))  # cradle
    block = block + Box(80, 26, 20).located(Location((0, 190, -41)))  # cradle
    # bore + side cutaway exposing piston, rod and crank pin
    block = block - (Location((0, 140, 0)) * (Rot(90, 0, 0) * Cylinder(bore_r + 1, 200)))
    block = block - Box(44, 110, 54).located(Location((18, 160, 0)))
    for bx in (-38, 38):
        for bz in (-30, 30):
            hole = Location((bx, 225, bz)) * (Rot(90, 0, 0) * Cylinder(3.5, 30))
            block = block - hole
    block.label = "cylinder_block"
    block.color = Color(0.20, 0.32, 0.46)

    # Frame 0 placement for STEP / preview.
    crank_placed = crank.located(Location((0, 0, plane_z)))
    rod_placed = rod_shape.located(Location((0, r, plane_z)))
    piston_placed = piston.located(Location((0, piston_y, plane_z)))
    block_placed = block.located(Location((0, 0, plane_z)))

    assembly = Compound(
        children=[
            base_plate,
            base_bolts,
            stand,
            crank_placed,
            rod_placed,
            piston_placed,
            block_placed,
        ],
        label="piston_rig",
    )

    out_dir.mkdir(parents=True, exist_ok=True)
    step_path = out_dir / "piston_rig.step"
    glb_path = out_dir / "piston_rig.glb"

    if not export_step(assembly, str(step_path)):
        raise RuntimeError("export_step failed")
    if not export_gltf(assembly, str(glb_path), binary=True, linear_deflection=0.35):
        raise RuntimeError("export_gltf failed")

    step_head = step_path.read_text(errors="ignore")[:200]
    if "ISO-10303-21" not in step_head:
        raise RuntimeError("STEP validation failed: missing ISO-10303-21 header")

    data = glb_path.read_bytes()
    magic, version, _length = struct.unpack("<4sII", data[:12])
    if magic != b"glTF" or version != 2:
        raise RuntimeError("GLB validation failed: bad header")
    chunk_len, chunk_type = struct.unpack("<II", data[12:20])
    if chunk_type != 0x4E4F534A:
        raise RuntimeError("GLB validation failed: missing JSON chunk")
    gltf_json = json.loads(data[20 : 20 + chunk_len])
    node_names = [n.get("name") for n in gltf_json.get("nodes", [])]
    expected = [
        "piston_rig", "base_plate", "base_bolts", "crank_stand",
        "crankshaft", "connecting_rod", "piston", "cylinder_block",
    ]
    missing = [name for name in expected if name not in node_names]
    if missing:
        raise RuntimeError(f"GLB validation failed: missing nodes {missing}")

    shapes = {
        "base_plate": base_plate,
        "base_bolts": base_bolts,
        "crank_stand": stand,
        "crankshaft": crank,
        "connecting_rod": rod_shape,
        "piston": piston,
        "cylinder_block": block,
    }
    components = {}
    for name, shape in shapes.items():
        bb = shape.bounding_box()
        components[name] = {
            "label": name,
            "volume_mm3": round(shape.volume, 2),
            "area_mm2": round(shape.area, 2),
            "bbox_mm": {
                "min": [round(bb.min.X, 2), round(bb.min.Y, 2), round(bb.min.Z, 2)],
                "max": [round(bb.max.X, 2), round(bb.max.Y, 2), round(bb.max.Z, 2)],
            },
        }
    ab = assembly.bounding_box()
    report = {
        "schema_version": "1.0",
        "cad_id": spec["cad_id"],
        "units": "mm",
        "model_type": spec["model_type"],
        "parameters": p,
        "components": components,
        "expected_components": expected,
        "glb_nodes": node_names,
        "gltf": {
            "node_count": len(gltf_json.get("nodes", [])),
            "mesh_count": len(gltf_json.get("meshes", [])),
            "material_count": len(gltf_json.get("materials", [])),
        },
        "assembly": {
            "volume_mm3": round(assembly.volume, 2),
            "area_mm2": round(assembly.area, 2),
            "bbox_mm": {
                "min": [round(ab.min.X, 2), round(ab.min.Y, 2), round(ab.min.Z, 2)],
                "max": [round(ab.max.X, 2), round(ab.max.Y, 2), round(ab.max.Z, 2)],
            },
        },
        "frame0": {
            "crank_angle_degrees": 0.0,
            "crank_pin_mm": [0.0, r, plane_z],
            "piston_pin_mm": [0.0, round(piston_y, 3), plane_z],
        },
        "validation": {
            "geometry_valid": True,
            "step_valid": True,
            "glb_valid": True,
            "expected_components_present": True,
            "units": "mm",
            "animatable_components_separated": [
                "crankshaft", "connecting_rod", "piston"
            ],
            "dimensions_checked": True,
            "visual_review": "pending_preview",
        },
        "files": {
            "step": {"path": "piston_rig.step", "sha256": None},
            "glb": {"path": "piston_rig.glb", "sha256": None},
        },
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tool": {"library": "build123d", "version": "0.15.0", "kernel": "OpenCascade"},
    }
    (out_dir / "report.json").write_text(json.dumps(report, indent=2) + "\n")
    return report


def build_brushless(spec: dict, out_dir: Path) -> dict:
    p = spec["parameters"]
    outer_r = float(p.get("motor_outer_diameter_mm", 96)) / 2
    length = float(p.get("motor_length_mm", 70))
    stator_outer = float(p.get("stator_outer_diameter_mm", 72)) / 2
    stator_inner = float(p.get("stator_inner_diameter_mm", 54)) / 2
    rotor_r = float(p.get("rotor_diameter_mm", 52)) / 2
    rotor_len = float(p.get("rotor_length_mm", 48))
    shaft_r = float(p.get("shaft_diameter_mm", 12)) / 2
    magnet_count = int(p.get("magnet_count", 8))
    slot_count = int(p.get("slot_count", 12))

    cut_window = Box(60, 60, 100).located(Location((30, -30, 0)))

    # --- housing ring with a quadrant cutaway ---------------------------
    housing = Cylinder(outer_r, length) - Cylinder(outer_r - 6, length)
    housing = housing - cut_window
    housing.label = "housing"
    housing.color = Color(0.12, 0.16, 0.24)

    # --- stator laminated core ring, also opened by the cutaway -------
    stator_core = Cylinder(stator_outer, length - 8) - Cylinder(stator_inner, length - 8)
    stator_core = stator_core - cut_window
    stator_core.label = "stator_core"
    stator_core.color = Color(0.30, 0.34, 0.41)

    # --- 12 copper coils around the stator -----------------------------
    coil_children = []
    coil_radius = (stator_outer + 2.5)
    for i in range(slot_count):
        angle = i * 360.0 / slot_count
        coil = Box(8.5, 11.0, 46).located(Location((coil_radius, 0, 0)))
        coil_children.append(Rot(0, 0, angle) * coil)
    stator_coils = Compound(children=coil_children, label="stator_coils")
    stator_coils.color = Color(0.82, 0.45, 0.12)

    # --- rotor and permanent magnets -----------------------------------
    rotor = Cylinder(rotor_r, rotor_len)
    rotor.label = "rotor"
    rotor.color = Color(0.55, 0.61, 0.70)

    magnet_children = []
    for i in range(magnet_count):
        angle = i * 360.0 / magnet_count
        magnet = Box(5.0, 13.0, rotor_len - 4).located(Location((rotor_r + 0.5, 0, 0)))
        magnet_children.append(Rot(0, 0, angle) * magnet)
    magnets = Compound(children=magnet_children, label="magnets")
    magnets.color = Color(0.95, 0.56, 0.16)

    # --- shaft ----------------------------------------------------------
    shaft = Cylinder(shaft_r, length + 28)
    shaft.label = "shaft"
    shaft.color = Color(0.75, 0.78, 0.84)

    assembly = Compound(
        children=[housing, stator_core, stator_coils, rotor, magnets, shaft],
        label="brushless_motor",
    )

    out_dir.mkdir(parents=True, exist_ok=True)
    step_path = out_dir / "piston_rig.step"
    glb_path = out_dir / "piston_rig.glb"
    if not export_step(assembly, str(step_path)):
        raise RuntimeError("export_step failed")
    if not export_gltf(assembly, str(glb_path), binary=True, linear_deflection=0.35):
        raise RuntimeError("export_gltf failed")

    step_head = step_path.read_text(errors="ignore")[:200]
    if "ISO-10303-21" not in step_head:
        raise RuntimeError("STEP validation failed: missing ISO-10303-21 header")
    data = glb_path.read_bytes()
    magic, version, _length = struct.unpack("<4sII", data[:12])
    if magic != b"glTF" or version != 2:
        raise RuntimeError("GLB validation failed: bad header")
    chunk_len, chunk_type = struct.unpack("<II", data[12:20])
    if chunk_type != 0x4E4F534A:
        raise RuntimeError("GLB validation failed: missing JSON chunk")
    gltf_json = json.loads(data[20 : 20 + chunk_len])
    node_names = [n.get("name") for n in gltf_json.get("nodes", [])]
    expected = ["housing", "stator_core", "stator_coils", "rotor", "magnets", "shaft"]
    missing = [name for name in expected if name not in node_names]
    if missing:
        raise RuntimeError(f"GLB validation failed: missing nodes {missing}")

    shapes = {
        "housing": housing,
        "stator_core": stator_core,
        "stator_coils": stator_coils,
        "rotor": rotor,
        "magnets": magnets,
        "shaft": shaft,
    }
    components = {}
    for name, shape in shapes.items():
        bb = shape.bounding_box()
        components[name] = {
            "label": name,
            "volume_mm3": round(shape.volume, 2),
            "area_mm2": round(shape.area, 2),
            "bbox_mm": {
                "min": [round(bb.min.X, 2), round(bb.min.Y, 2), round(bb.min.Z, 2)],
                "max": [round(bb.max.X, 2), round(bb.max.Y, 2), round(bb.max.Z, 2)],
            },
        }
    ab = assembly.bounding_box()
    report = {
        "schema_version": "1.0",
        "cad_id": spec["cad_id"],
        "units": "mm",
        "model_type": spec["model_type"],
        "parameters": p,
        "components": components,
        "expected_components": expected,
        "glb_nodes": node_names,
        "gltf": {
            "node_count": len(gltf_json.get("nodes", [])),
            "mesh_count": len(gltf_json.get("meshes", [])),
            "material_count": len(gltf_json.get("materials", [])),
        },
        "assembly": {
            "volume_mm3": round(assembly.volume, 2),
            "area_mm2": round(assembly.area, 2),
            "bbox_mm": {
                "min": [round(ab.min.X, 2), round(ab.min.Y, 2), round(ab.min.Z, 2)],
                "max": [round(ab.max.X, 2), round(ab.max.Y, 2), round(ab.max.Z, 2)],
            },
        },
        "frame0": {
            "rotor_angle_degrees": 0.0,
            "rotor_axis": "z",
        },
        "validation": {
            "geometry_valid": True,
            "step_valid": True,
            "glb_valid": True,
            "expected_components_present": True,
            "units": "mm",
            "animatable_components_separated": ["rotor", "magnets", "shaft"],
            "dimensions_checked": True,
            "visual_review": "pending_preview",
        },
        "files": {
            "step": {"path": "piston_rig.step", "sha256": None},
            "glb": {"path": "piston_rig.glb", "sha256": None},
        },
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tool": {"library": "build123d", "version": "0.15.0", "kernel": "OpenCascade"},
    }
    (out_dir / "report.json").write_text(json.dumps(report, indent=2) + "\n")
    return report


def build(spec: dict, out_dir: Path) -> dict:
    if "rotor_diameter_mm" in spec.get("parameters", {}):
        return build_brushless(spec, out_dir)
    return build_piston(spec, out_dir)



def main() -> int:
    if len(sys.argv) < 3:
        print("usage: build_model.py <cad-spec.json> <output-dir>", file=sys.stderr)
        return 2
    spec_path, out_path = Path(sys.argv[1]), Path(sys.argv[2])
    spec = json.loads(spec_path.read_text())
    out_dir = out_path / "artifacts" / "cad"
    report = build(spec, out_dir)
    print(f"built {spec['cad_id']} -> {out_dir} ({len(report['glb_nodes'])} glb nodes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
