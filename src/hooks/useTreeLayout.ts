import type { Node, Edge } from '@xyflow/react';
import { useMemo } from 'react';
import type {
  Person,
  Relation,
  ParentRelationType,
  UnionStatus,
} from '@shared/types';
import {
  getParents,
  getSpouses,
  getSpouseRelation,
  getAncestorIds,
  getDescendantIds,
  parentRelationShortLabel,
  pairKey,
} from '@shared/genealogy';

const NODE_W = 180;
const FAMILY_W = 96;
const H_GAP = 40;
const V_GAP = 140;
const ROW_H = 90;

interface LayoutArgs {
  persons: Person[];
  relations: Relation[];
  focusId: string | null;
  viewMode: 'full' | 'ancestors' | 'descendants';
  onSelect: (p: Person) => void;
}

const pes = (type?: ParentRelationType, focused = false) => ({
  strokeWidth: focused ? 3 : 2,
  stroke:
    type === 'ADOPTIVE'
      ? '#7c3aed'
      : type === 'STEP'
        ? '#f97316'
        : type === 'UNKNOWN'
          ? '#94a3b8'
          : focused
            ? '#4f46e5'
            : '#64748b',
  strokeDasharray:
    type === 'ADOPTIVE'
      ? '7 4'
      : type === 'STEP'
        ? '2 5'
        : type === 'UNKNOWN'
          ? '8 5'
          : undefined,
});
const ues = (status?: UnionStatus, focused = false) => ({
  strokeWidth: focused ? 3 : 2,
  stroke:
    status === 'DIVORCED'
      ? '#ef4444'
      : status === 'SEPARATED'
        ? '#f97316'
        : status === 'PARTNERSHIP'
          ? '#8b5cf6'
          : status === 'MARRIED'
            ? '#f59e0b'
            : '#cbd5e1',
  strokeDasharray:
    status === 'DIVORCED' ? '8 5' : status === 'SEPARATED' ? '5 5' : undefined,
});

export const useTreeLayout = ({
  persons,
  relations,
  focusId,
  viewMode,
  onSelect,
}: LayoutArgs) =>
  useMemo(() => {
    let visible = persons;
    if (focusId && viewMode !== 'full') {
      const base = new Set<string>([focusId]);
      if (viewMode === 'ancestors')
        getAncestorIds(relations, focusId).forEach((id) => base.add(id));
      else getDescendantIds(relations, focusId).forEach((id) => base.add(id));
      let expanded = true;
      while (expanded) {
        expanded = false;
        persons.forEach((p) => {
          getSpouses(relations, p.id).forEach((sid) => {
            if (base.has(p.id) && !base.has(sid)) {
              base.add(sid);
              expanded = true;
            }
            if (base.has(sid) && !base.has(p.id)) {
              base.add(p.id);
              expanded = true;
            }
          });
        });
      }
      visible = persons.filter((p) => base.has(p.id));
    }
    const byId = new Map(visible.map((p) => [p.id, p]));

    const depthCache = new Map<string, number>();
    const depth = (id: string): number => {
      if (depthCache.has(id)) return depthCache.get(id)!;
      const pids = getParents(relations, id).filter((pid) => byId.has(pid));
      if (pids.length === 0) {
        depthCache.set(id, 0);
        return 0;
      }
      const d = 1 + Math.max(...pids.map((pid) => depth(pid)));
      depthCache.set(id, d);
      return d;
    };
    visible.forEach((p) => depth(p.id));

    for (let iter = 0; iter < visible.length * 2; iter++) {
      let changed = false;
      visible.forEach((p) => {
        getSpouses(relations, p.id).forEach((sid) => {
          if (!byId.has(sid)) return;
          const a = Math.max(
            depthCache.get(p.id) || 0,
            depthCache.get(sid) || 0,
          );
          if ((depthCache.get(p.id) || 0) !== a) {
            depthCache.set(p.id, a);
            changed = true;
          }
          if ((depthCache.get(sid) || 0) !== a) {
            depthCache.set(sid, a);
            changed = true;
          }
        });
      });
      visible.forEach((p) => {
        const pids = getParents(relations, p.id).filter((pid) => byId.has(pid));
        if (pids.length === 0) return;
        const md = Math.max(
          ...pids.map((pid) => (depthCache.get(pid) || 0) + 1),
        );
        if ((depthCache.get(p.id) || 0) < md) {
          depthCache.set(p.id, md);
          changed = true;
        }
      });
      if (!changed) break;
    }
    const genOf = (id: string) => depthCache.get(id) || 0;

    const generations = new Map<number, Person[]>();
    visible.forEach((p) => {
      const d = genOf(p.id);
      if (!generations.has(d)) generations.set(d, []);
      generations.get(d)!.push(p);
    });
    const orderRow = (row: Person[]): Person[] => {
      const seen = new Set<string>();
      const ordered: Person[] = [];
      row.forEach((p) => {
        if (seen.has(p.id)) return;
        ordered.push(p);
        seen.add(p.id);
        const sids = getSpouses(relations, p.id);
        const spouse = row.find((x) => !seen.has(x.id) && sids.includes(x.id));
        if (spouse) {
          ordered.push(spouse);
          seen.add(spouse.id);
        }
      });
      return ordered;
    };

    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const nodePositions = new Map<string, { x: number; y: number }>();
    const maxCount = Math.max(
      1,
      ...Array.from(generations.values()).map((r) => r.length),
    );
    const totalWidth = maxCount * (NODE_W + H_GAP);

    Array.from(generations.entries())
      .sort((a, b) => a[0] - b[0])
      .forEach(([gen, rawRow]) => {
        const row = orderRow(rawRow);
        const rw = row.length * (NODE_W + H_GAP);
        const sx = (totalWidth - rw) / 2;
        row.forEach((p, i) => {
          const pos = {
            x: sx + i * (NODE_W + H_GAP),
            y: gen * (ROW_H + V_GAP),
          };
          nodePositions.set(p.id, pos);
          nodes.push({
            id: p.id,
            type: 'person',
            position: pos,
            data: { person: p, focused: p.id === focusId, onSelect },
          });
        });
      });

    const familyPairs = new Map<
      string,
      {
        id: string;
        a: Person;
        b: Person;
        status: UnionStatus;
        children: Person[];
      }
    >();
    const ensure = (a: Person, b: Person) => {
      const key = pairKey(a.id, b.id);
      if (!familyPairs.has(key)) {
        const rel =
          getSpouseRelation(relations, a.id) ||
          getSpouseRelation(relations, b.id);
        familyPairs.set(key, {
          id: `family-${key}`,
          a,
          b,
          status: rel?.unionStatus || 'UNKNOWN',
          children: [],
        });
      }
      return familyPairs.get(key)!;
    };

    visible.forEach((p) => {
      getSpouses(relations, p.id).forEach((sid) => {
        if (byId.has(sid) && p.id < sid) ensure(p, byId.get(sid)!);
      });
    });
    visible.forEach((p) => {
      const pids = getParents(relations, p.id).filter((pid) => byId.has(pid));
      if (pids.length === 0) return;
      let found = false;
      for (let i = 0; i < pids.length && !found; i++)
        for (let j = i + 1; j < pids.length && !found; j++) {
          const a = byId.get(pids[i]);
          const b = byId.get(pids[j]);
          if (a && b && nodePositions.has(a.id) && nodePositions.has(b.id)) {
            ensure(a, b).children.push(p);
            found = true;
          }
        }
      if (!found) {
        // Rattache l'enfant au premier parent POSITIONNÉ (et non forcément
        // pids[0]) : sinon l'arête serait silencieusement perdue.
        const parentId = pids.find((pid) => nodePositions.has(pid));
        if (parentId) {
          const rel = relations.find(
            (r) =>
              r.type === 'PARENT_CHILD' && r.from === parentId && r.to === p.id,
          );
          const fe = p.id === focusId || parentId === focusId;
          edges.push({
            id: `e-${parentId}-${p.id}`,
            source: parentId,
            target: p.id,
            type: 'smoothstep',
            label: parentRelationShortLabel(rel?.parentRelationType),
            labelStyle: { fill: '#475569', fontSize: 10, fontWeight: 700 },
            labelBgStyle: { fill: 'rgba(255,255,255,0.9)', fillOpacity: 0.9 },
            style: pes(rel?.parentRelationType, fe),
          });
        }
      }
    });

    familyPairs.forEach((family) => {
      const aPos = nodePositions.get(family.a.id);
      const bPos = nodePositions.get(family.b.id);
      if (!aPos || !bPos) return;
      const aC = aPos.x + NODE_W / 2;
      const bC = bPos.x + NODE_W / 2;
      const pg = Math.max(genOf(family.a.id), genOf(family.b.id));
      const y = pg * (ROW_H + V_GAP) + 108;
      const x = (aC + bC) / 2 - FAMILY_W / 2;
      nodes.push({
        id: family.id,
        type: 'family',
        position: { x, y },
        data: { status: family.status },
        draggable: false,
        selectable: false,
      });
      [family.a, family.b].forEach((partner) => {
        const fe =
          partner.id === focusId ||
          family.children.some((c) => c.id === focusId);
        edges.push({
          id: `u-${family.id}-${partner.id}`,
          source: partner.id,
          target: family.id,
          type: 'smoothstep',
          style: ues(family.status, fe),
        });
      });
      family.children.forEach((child) => {
        const rel = relations.find(
          (r) =>
            r.type === 'PARENT_CHILD' &&
            r.to === child.id &&
            (r.from === family.a.id || r.from === family.b.id),
        );
        const fe =
          child.id === focusId ||
          family.a.id === focusId ||
          family.b.id === focusId;
        edges.push({
          id: `fc-${family.id}-${child.id}`,
          source: family.id,
          target: child.id,
          type: 'smoothstep',
          label: parentRelationShortLabel(rel?.parentRelationType),
          labelStyle: { fill: '#475569', fontSize: 10, fontWeight: 700 },
          labelBgStyle: { fill: 'rgba(255,255,255,0.9)', fillOpacity: 0.9 },
          style: pes(rel?.parentRelationType, fe),
        });
      });
    });

    return { nodes, edges };
  }, [persons, relations, focusId, viewMode, onSelect]);
