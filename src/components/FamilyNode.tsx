import { Handle, Position } from '@xyflow/react';
import type { UnionStatus } from '@shared/types';
import { unionStatusLabel } from '@shared/genealogy';
const statusStyle: Record<UnionStatus, string> = {
  MARRIED: 'border-amber-300 bg-amber-50 text-amber-700',
  PARTNERSHIP: 'border-violet-300 bg-violet-50 text-violet-700',
  DIVORCED: 'border-red-300 bg-red-50 text-red-700',
  SEPARATED: 'border-orange-300 bg-orange-50 text-orange-700',
  UNKNOWN: 'border-slate-300 bg-white text-slate-600',
};
export const FamilyNode = ({
  data,
}: {
  data: { status: UnionStatus; label?: string };
}) => {
  const style = statusStyle[data.status] || statusStyle.UNKNOWN;
  return (
    <div
      className={`rounded-full border px-3 py-1 text-[11px] font-semibold shadow-sm ${style}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-amber-400" />
      {data.label || unionStatusLabel(data.status)}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-400"
      />
    </div>
  );
};
