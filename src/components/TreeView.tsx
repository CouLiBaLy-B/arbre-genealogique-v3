import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useMemo } from 'react';
import type { Person } from '@shared/types';
import { useStore } from '../store';
import { useTreeLayout } from '../hooks/useTreeLayout';
import { PersonNode } from './PersonNode';
import { FamilyNode } from './FamilyNode';
interface Props {
  onSelect: (p: Person) => void;
}
export const TreeView = ({ onSelect }: Props) => {
  const persons = useStore((s) => s.persons);
  const relations = useStore((s) => s.relations);
  const focusId = useStore((s) => s.focusedPersonId);
  const viewMode = useStore((s) => s.treeDisplayMode);
  const showPrivate = useStore((s) => s.showPrivate);
  const visible = useMemo(
    () => (showPrivate ? persons : persons.filter((p) => !p.isPrivate)),
    [persons, showPrivate],
  );
  const nodeTypes = useMemo(
    () => ({ person: PersonNode, family: FamilyNode }),
    [],
  );
  const { nodes, edges } = useTreeLayout({
    persons: visible,
    relations,
    focusId,
    viewMode,
    onSelect,
  });
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      minZoom={0.2}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={20}
        size={1}
        color="#e2e8f0"
      />
      <Controls showInteractive={false} />
      <MiniMap
        nodeColor={(n) => {
          if (n.type === 'family') return '#f59e0b';
          const g = (n.data as { person?: Person }).person?.gender;
          return g === 'MALE'
            ? '#0ea5e9'
            : g === 'FEMALE'
              ? '#f43f5e'
              : '#94a3b8';
        }}
        maskColor="rgba(241,245,249,0.7)"
        className="!rounded-lg"
      />
    </ReactFlow>
  );
};
