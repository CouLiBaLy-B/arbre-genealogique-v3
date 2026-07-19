import { Handle, Position } from '@xyflow/react';
import type { Person } from '@shared/types';
import { initials, primaryPhotoUrl, year } from '@shared/genealogy';
const genderRing: Record<string, string> = {
  MALE: 'ring-sky-400',
  FEMALE: 'ring-rose-400',
  UNKNOWN: 'ring-slate-300',
};
export const PersonNode = ({
  data,
}: {
  data: { person: Person; focused?: boolean; onSelect?: (p: Person) => void };
}) => {
  const { person, focused, onSelect } = data;
  return (
    <div
      className={`relative cursor-pointer rounded-xl border-2 bg-white px-3 py-2.5 shadow-sm transition-all hover:shadow-md min-w-[160px] max-w-[200px] ${focused ? 'border-indigo-400 ring-2 ring-indigo-200 shadow-lg scale-110 z-10' : 'border-slate-200'}`}
      onClick={() => onSelect?.(person)}
    >
      <Handle type="target" position={Position.Top} className="!bg-slate-400" />
      <div className="flex items-center gap-2.5">
        {primaryPhotoUrl(person) ? (
          <img
            src={primaryPhotoUrl(person)}
            className={`h-8 w-8 rounded-full object-cover ring-2 ${genderRing[person.gender]}`}
          />
        ) : (
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white ${person.gender === 'MALE' ? 'bg-sky-500' : person.gender === 'FEMALE' ? 'bg-rose-500' : 'bg-slate-400'}`}
          >
            {initials(person)}
          </span>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-800">
            {person.firstName}
          </div>
          <div className="truncate text-xs font-medium text-slate-500">
            {person.lastName}
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
        <span>
          {year(person.birthDate) || '?'}
          {person.deathDate ? `–${year(person.deathDate)}` : ''}
        </span>
        {person.profession && (
          <span className="truncate">· {person.profession}</span>
        )}
      </div>
      {person.isPrivate && (
        <div className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1 text-[9px] font-bold text-white shadow">
          🔒
        </div>
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-400"
      />
    </div>
  );
};
