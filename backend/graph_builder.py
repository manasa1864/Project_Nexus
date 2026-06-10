"""
Generates knowledge graph nodes, edges, and territories from a list of user documents.
Layout is deterministic — same documents always produce the same graph shape.
"""

import math
import re


def _slug(text: str) -> str:
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


def _float_phase(seed: str) -> float:
    h = 0
    for c in seed:
        h = (h * 31 + ord(c)) & 0xFFFFFFFF
    return round((h % 1000) / 1000 * math.pi * 2, 4)


def _concept_radius(importance: int) -> int:
    return {1: 16, 2: 22, 3: 28}.get(importance, 20)


def _cluster_radius(n_concepts: int) -> int:
    return max(38, min(70, 34 + n_concepts * 4))


CANVAS_W = 1200
CANVAS_H = 660
DOC_Y    = 82
CLUSTER_Y = 334
LP_Y     = 608
CONCEPT_BASE_R = 155


def build(docs: list[dict]) -> dict:
    if not docs:
        return {"nodes": [], "edges": [], "territories": []}

    # ── 1. Cluster membership ──────────────────────────────────────────
    cluster_docs: dict[str, list[dict]] = {}
    for doc in docs:
        cl = (doc.get("cluster") or "Uncategorized").strip()
        cluster_docs.setdefault(cl, []).append(doc)

    cluster_names = sorted(cluster_docs.keys())
    n_cl = len(cluster_names)

    # ── 2. Cluster x-positions ─────────────────────────────────────────
    spacing = max(240, min(320, (CANVAS_W - 200) / max(n_cl, 1)))
    total_w = spacing * (n_cl - 1)
    start_x = (CANVAS_W - total_w) / 2

    cluster_x: dict[str, float] = {
        cl: round(start_x + i * spacing, 1)
        for i, cl in enumerate(cluster_names)
    }
    # Alternate y slightly so dense graphs breathe
    cluster_y_map: dict[str, float] = {
        cl: round(CLUSTER_Y + (i % 2) * -22, 1)
        for i, cl in enumerate(cluster_names)
    }

    cluster_id: dict[str, str] = {cl: f"c-{_slug(cl)}" for cl in cluster_names}

    # ── 3. Concept extraction ──────────────────────────────────────────
    concept_info: dict[str, dict] = {}
    for doc in docs:
        doc_cl = (doc.get("cluster") or "Uncategorized").strip()
        cid = cluster_id[doc_cl]
        for concept in (doc.get("concept_list") or []):
            concept = concept.strip()
            if not concept:
                continue
            if concept not in concept_info:
                concept_info[concept] = {"doc_ids": set(), "cluster_ids": set()}
            concept_info[concept]["doc_ids"].add(doc["id"])
            concept_info[concept]["cluster_ids"].add(cid)

    for info in concept_info.values():
        n = len(info["doc_ids"])
        info["importance"] = 3 if n >= 3 else (2 if n == 2 else 1)

    def _tier(info: dict) -> str:
        if len(info["cluster_ids"]) >= 2:
            return "foundation"
        if len(info["doc_ids"]) == 1:
            return "advanced"
        return "core"

    def _primary_cid(concept: str) -> str:
        counts: dict[str, int] = {}
        for doc in docs:
            if concept in (doc.get("concept_list") or []):
                cl = (doc.get("cluster") or "Uncategorized").strip()
                cid = cluster_id[cl]
                counts[cid] = counts.get(cid, 0) + 1
        return max(counts, key=lambda k: counts[k]) if counts else list(cluster_id.values())[0]

    # ── 4. Concept positions ───────────────────────────────────────────
    cluster_concept_lists: dict[str, list[str]] = {cid: [] for cid in cluster_id.values()}
    concept_primary: dict[str, str] = {}
    for concept in concept_info:
        pc = _primary_cid(concept)
        cluster_concept_lists[pc].append(concept)
        concept_primary[concept] = pc

    concept_xy: dict[str, tuple[float, float]] = {}
    for cid, cid_concepts in cluster_concept_lists.items():
        if not cid_concepts:
            continue
        cl_name = next(cl for cl, v in cluster_id.items() if v == cid)
        cx = cluster_x[cl_name]
        cy = cluster_y_map[cl_name]
        for i, concept in enumerate(sorted(cid_concepts)):
            tier = _tier(concept_info[concept])
            r = CONCEPT_BASE_R * (0.62 if tier == "foundation" else 1.0 if tier == "core" else 1.36)
            angle = -math.pi / 2 + (2 * math.pi * i / len(cid_concepts))
            px = max(55, min(CANVAS_W - 55, cx + r * math.cos(angle)))
            py = max(DOC_Y + 45, min(LP_Y - 55, cy + r * math.sin(angle)))
            concept_xy[concept] = (round(px, 1), round(py, 1))

    # ── 5. Document positions ──────────────────────────────────────────
    doc_xy: dict[str, tuple[float, float]] = {}
    for cl, cl_docs in cluster_docs.items():
        cx = cluster_x[cl]
        n = len(cl_docs)
        for i, doc in enumerate(cl_docs):
            offset = (i - (n - 1) / 2) * 115
            doc_xy[doc["id"]] = (round(cx + offset, 1), DOC_Y)

    # ── 6. Build nodes ─────────────────────────────────────────────────
    nodes = []

    for cl in cluster_names:
        cid = cluster_id[cl]
        n_concepts = len(cluster_concept_lists.get(cid, []))
        n_docs = len(cluster_docs[cl])
        nodes.append({
            "id": cid,
            "type": "cluster",
            "label": cl,
            "x": cluster_x[cl],
            "y": cluster_y_map[cl],
            "radius": _cluster_radius(n_concepts),
            "floatPhase": _float_phase(cid),
            "clusterConcepts": n_concepts,
            "clusterDocs": n_docs,
        })

    for doc in docs:
        dx, dy = doc_xy[doc["id"]]
        label = doc.get("name") or doc["id"]
        w = max(88, min(180, len(label) * 7 + 32))
        nodes.append({
            "id": doc["id"],
            "type": "document",
            "label": label,
            "x": dx,
            "y": dy,
            "width": w,
            "height": 46,
            "floatPhase": _float_phase(doc["id"]),
            "fileType": (doc.get("file_type") or "").upper(),
            "conceptCount": len(doc.get("concept_list") or []),
            "density": doc.get("density") or 0,
            "primaryClusterId": cluster_id.get((doc.get("cluster") or "Uncategorized").strip(), ""),
        })

    for concept, info in concept_info.items():
        px, py = concept_xy.get(concept, (600, 400))
        tier = _tier(info)
        con_id = f"con-{_slug(concept)}"
        nodes.append({
            "id": con_id,
            "type": "concept",
            "label": concept,
            "x": px,
            "y": py,
            "radius": _concept_radius(info["importance"]),
            "importance": info["importance"],
            "floatPhase": _float_phase(con_id),
            "tier": tier,
            "docCount": len(info["doc_ids"]),
            "isShared": len(info["cluster_ids"]) >= 2,
            "clusterIds": list(info["cluster_ids"]),
        })

    clusters_by_x = sorted(cluster_names, key=lambda cl: cluster_x[cl])
    n_lp = len(clusters_by_x)
    lp_spacing = max(180, min(280, (CANVAS_W - 280) / max(n_lp - 1, 1))) if n_lp > 1 else 0
    lp_start = (CANVAS_W - lp_spacing * (n_lp - 1)) / 2
    for i, cl in enumerate(clusters_by_x):
        lp_id = f"lp-{_slug(cl)}"
        short = cl[:15] + ("…" if len(cl) > 15 else "")
        nodes.append({
            "id": lp_id,
            "type": "learningPath",
            "label": short,
            "x": round(lp_start + i * lp_spacing, 1),
            "y": LP_Y,
            "size": 30,
            "floatPhase": _float_phase(lp_id),
            "step": i + 1,
        })

    # ── 7. Build edges ─────────────────────────────────────────────────
    edges = []
    con_id_map = {c: f"con-{_slug(c)}" for c in concept_info}

    for doc in docs:
        cl = (doc.get("cluster") or "Uncategorized").strip()
        edges.append({"source": doc["id"], "target": cluster_id[cl], "type": "source", "strength": 2})

    for cid, cid_concepts in cluster_concept_lists.items():
        for concept in cid_concepts:
            edges.append({"source": cid, "target": con_id_map[concept], "type": "membership", "strength": 1})

    for doc in docs:
        for concept in (doc.get("concept_list") or []):
            if concept in con_id_map:
                edges.append({
                    "source": doc["id"],
                    "target": con_id_map[concept],
                    "type": "source",
                    "strength": concept_info[concept]["importance"],
                })

    foundation = [c for c, info in concept_info.items() if _tier(info) == "foundation"]
    core_c     = [c for c, info in concept_info.items() if _tier(info) == "core"]
    advanced   = [c for c, info in concept_info.items() if _tier(info) == "advanced"]

    for fc in foundation:
        fc_cl = set(concept_info[fc]["cluster_ids"])
        for cc in core_c:
            if fc_cl & set(concept_info[cc]["cluster_ids"]):
                edges.append({"source": con_id_map[fc], "target": con_id_map[cc], "type": "prerequisite", "strength": 2})

    for cc in core_c:
        cc_cl = set(concept_info[cc]["cluster_ids"])
        for ac in advanced:
            if cc_cl & set(concept_info[ac]["cluster_ids"]):
                edges.append({"source": con_id_map[cc], "target": con_id_map[ac], "type": "builds-on", "strength": 2})

    seen_related: set[tuple] = set()
    for i, doc_a in enumerate(docs):
        ca = set(doc_a.get("concept_list") or [])
        cl_a = doc_a.get("cluster") or "Uncategorized"
        for doc_b in docs[i + 1:]:
            cb = set(doc_b.get("concept_list") or [])
            cl_b = doc_b.get("cluster") or "Uncategorized"
            shared = ca & cb
            if cl_a == cl_b or len(shared) >= 2:
                key = tuple(sorted([doc_a["id"], doc_b["id"]]))
                if key not in seen_related:
                    seen_related.add(key)
                    edges.append({
                        "source": doc_a["id"],
                        "target": doc_b["id"],
                        "type": "related",
                        "strength": min(3, len(shared) + (1 if cl_a == cl_b else 0)),
                    })

    for i, cl in enumerate(clusters_by_x[:-1]):
        edges.append({
            "source": f"lp-{_slug(cl)}",
            "target": f"lp-{_slug(clusters_by_x[i + 1])}",
            "type": "study-next",
            "strength": 3,
        })

    for cl in clusters_by_x:
        edges.append({"source": f"lp-{_slug(cl)}", "target": cluster_id[cl], "type": "membership", "strength": 1})

    # ── 8. Territories ─────────────────────────────────────────────────
    territories = []
    for cl in cluster_names:
        cid = cluster_id[cl]
        cx = cluster_x[cl]
        cy = cluster_y_map[cl]
        n_c = len(cluster_concept_lists.get(cid, []))
        n_d = len(cluster_docs[cl])
        rx = max(105, 80 + n_c * 13 + n_d * 9)
        ry = max(95,  68 + n_c * 11 + n_d * 7)
        territories.append({
            "id": cid,
            "cx": cx,
            "cy": cy,
            "rx": rx,
            "ry": ry,
            "label": cl.upper(),
        })

    return {"nodes": nodes, "edges": edges, "territories": territories}
