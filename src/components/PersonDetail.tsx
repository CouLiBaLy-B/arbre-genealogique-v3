import React from 'react';
import {
  Drawer,
  Button,
  Tag,
  Divider,
  Timeline,
  Empty,
  Popconfirm,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  UserAddOutlined,
  AimOutlined,
  LinkOutlined,
} from '@ant-design/icons';
import type { Person } from '@shared/types';
import { useStore } from '../store';
import {
  fullName,
  lifespan,
  age,
  isAlive,
  initials,
  primaryPhotoUrl,
  unionStatusLabel,
  parentRelationShortLabel,
  getSpouseRelation,
} from '@shared/genealogy';

interface Props {
  person: Person | null;
  onClose: () => void;
  onSelect: (p: Person) => void;
  onAddRelation: () => void;
}

const gc: Record<string, string> = {
  MALE: 'blue',
  FEMALE: 'magenta',
  UNKNOWN: 'default',
};

export const PersonDetail = ({
  person,
  onClose,
  onSelect,
  onAddRelation,
}: Props) => {
  const relations = useStore((s) => s.relations);
  const openEdit = useStore((s) => s.openEdit);
  const openCreate = useStore((s) => s.openCreate);
  const remove = useStore((s) => s.removePerson);
  const setFocus = useStore((s) => s.focusPerson);
  const children = useStore((s) => s.getChildrenOf);
  const parents = useStore((s) => s.getParentsOf);
  const spouse = useStore((s) => s.getSpouseOf);
  const siblings = useStore((s) => s.getSiblingsOf);
  const events = useStore((s) => s.getEventsOf);

  if (!person) return null;
  const cl = children(person.id);
  const pl = parents(person.id);
  const sp = spouse(person.id);
  const srel = sp ? getSpouseRelation(relations, person.id) : undefined;
  const sl = siblings(person.id);
  const el = events(person.id);

  const RL = ({
    p,
    detail,
    tone = 'slate',
  }: {
    p: Person;
    detail: string;
    tone?: string;
  }) => (
    <button
      onClick={() => {
        setFocus(p.id);
        onSelect(p);
      }}
      className="group flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left hover:border-indigo-200 hover:bg-indigo-50"
    >
      {primaryPhotoUrl(p) ? (
        <img
          src={primaryPhotoUrl(p)}
          className="h-8 w-8 rounded-full object-cover"
        />
      ) : (
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold text-white ${tone === 'amber' ? 'bg-amber-500' : tone === 'indigo' ? 'bg-indigo-500' : 'bg-slate-400'}`}
        >
          {initials(p)}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-700">
          {fullName(p)}
        </span>
        <span className="block truncate text-xs text-slate-400">{detail}</span>
      </span>
    </button>
  );

  return (
    <Drawer
      open={!!person}
      onClose={onClose}
      width={420}
      title="Fiche personne"
      extra={
        <Button icon={<AimOutlined />} onClick={() => setFocus(person.id)}>
          Centrer
        </Button>
      }
    >
      <div className="flex items-center gap-4">
        {primaryPhotoUrl(person) ? (
          <img
            src={primaryPhotoUrl(person)}
            className="h-16 w-16 rounded-full object-cover ring-2 ring-white shadow"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xl font-bold text-white">
            {initials(person)}
          </div>
        )}
        <div>
          <h2 className="text-xl font-semibold text-slate-800">
            {fullName(person)}
          </h2>
          <div className="mt-1 flex items-center gap-2">
            <Tag color={gc[person.gender]}>
              {person.gender === 'MALE'
                ? 'Homme'
                : person.gender === 'FEMALE'
                  ? 'Femme'
                  : 'Inconnu'}
            </Tag>
            <Tag color={isAlive(person) ? 'green' : 'default'}>
              {isAlive(person) ? 'Vivant' : 'Décédé'}
            </Tag>
            {person.isPrivate && <Tag color="orange">Privé</Tag>}
          </div>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button
          type="primary"
          icon={<EditOutlined />}
          onClick={() => openEdit(person)}
        >
          Modifier
        </Button>
        <Button icon={<UserAddOutlined />} onClick={() => openCreate()}>
          Ajouter enfant
        </Button>
        <Button icon={<LinkOutlined />} onClick={onAddRelation}>
          Relation
        </Button>
        <Popconfirm
          title="Supprimer ?"
          okText="Supprimer"
          cancelText="Annuler"
          okButtonProps={{ danger: true }}
          onConfirm={() => {
            remove(person.id);
            onClose();
          }}
        >
          <Button danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </div>
      <Divider />
      <div className="space-y-2 text-sm">
        <Fact label="Vie" value={lifespan(person) || '—'} />
        {age(person) !== null && (
          <Fact
            label="Âge"
            value={`${age(person)} ans${isAlive(person) ? '' : ' (au décès)'}`}
          />
        )}
        <Fact label="Naissance" value={person.birthPlace || '—'} />
        <Fact label="Profession" value={person.profession || '—'} />
      </div>
      {person.biography && (
        <>
          <Divider plain>Biographie</Divider>
          <p className="text-sm text-slate-600">{person.biography}</p>
        </>
      )}
      {person.photos?.length > 0 && (
        <>
          <Divider plain>Photos</Divider>
          <div className="flex flex-wrap gap-2">
            {person.photos.map((ph) => (
              <img
                key={ph.id}
                src={ph.url}
                className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200"
              />
            ))}
          </div>
        </>
      )}
      <Divider plain>Relations</Divider>
      <div className="space-y-3">
        <RG
          label="Parents"
          items={pl.map((p) => ({
            person: p,
            detail: parentRelationShortLabel(
              relations.find(
                (r) =>
                  r.type === 'PARENT_CHILD' &&
                  r.from === p.id &&
                  r.to === person.id,
              )?.parentRelationType,
            ),
            tone: 'indigo' as const,
          }))}
          Link={RL}
        />
        <RG
          label="Conjoint(e)"
          items={
            sp
              ? [
                  {
                    person: sp,
                    detail: unionStatusLabel(srel?.unionStatus),
                    tone: 'amber' as const,
                  },
                ]
              : []
          }
          Link={RL}
        />
        <RG
          label="Enfants"
          items={cl.map((c) => ({
            person: c,
            detail: parentRelationShortLabel(
              relations.find(
                (r) =>
                  r.type === 'PARENT_CHILD' &&
                  r.to === c.id &&
                  r.from === person.id,
              )?.parentRelationType,
            ),
            tone: 'indigo' as const,
          }))}
          Link={RL}
        />
        <RG
          label="Fratrie"
          items={sl.map((s) => ({
            person: s,
            detail: '',
            tone: 'slate' as const,
          }))}
          Link={RL}
        />
      </div>
      <Divider plain>Chronologie</Divider>
      {el.length > 0 ? (
        <Timeline
          items={el.map((e) => {
            const cs: Record<string, string> = {
              BIRTH: 'green',
              DEATH: 'gray',
              MARRIAGE: 'gold',
              DIVORCE: 'red',
              OTHER: 'blue',
            };
            return {
              color: cs[e.type] || 'blue',
              children: (
                <span>
                  <strong>{e.type}</strong> —{' '}
                  {e.date ? new Date(e.date).toLocaleDateString('fr-FR') : '?'}
                  {e.place ? `, ${e.place}` : ''}
                </span>
              ),
            };
          })}
        />
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Aucun événement"
        />
      )}
    </Drawer>
  );
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4">
    <span className="text-slate-400">{label}</span>
    <span className="text-right font-medium text-slate-700">{value}</span>
  </div>
);

const RG = ({
  label,
  items,
  Link,
}: {
  label: string;
  items: {
    person: Person;
    detail: string;
    tone: 'slate' | 'amber' | 'indigo';
  }[];
  Link: (props: {
    p: Person;
    detail: string;
    tone?: string;
  }) => React.ReactElement;
}) => (
  <div>
    <div className="mb-1 text-xs uppercase tracking-wide text-slate-400">
      {label}
    </div>
    {items.length ? (
      <div className="grid gap-1.5">
        {items.map((i) => (
          <Link
            key={i.person.id}
            p={i.person}
            detail={i.detail}
            tone={i.tone}
          />
        ))}
      </div>
    ) : (
      <span className="text-sm text-slate-300">—</span>
    )}
  </div>
);
