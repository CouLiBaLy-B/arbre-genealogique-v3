import { useEffect, useState } from 'react';
import {
  Select,
  Segmented,
  Button,
  Tooltip,
  message,
  Upload,
  Table,
  Tag,
  Timeline,
  Empty,
  Dropdown,
} from 'antd';
import {
  UserAddOutlined,
  BarChartOutlined,
  DownloadOutlined,
  UploadOutlined,
  ReloadOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  PartitionOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { ReactFlowProvider } from '@xyflow/react';
import type { Person, ViewMode, TreeDisplayMode } from '@shared/types';
import { fullName, age, isAlive } from '@shared/genealogy';
import { useStore } from '../store';
import { useAuthStore } from '../authStore';
import { exportGEDCOM } from '../utils/gedcom';
import { TreeView } from '../components/TreeView';
import { PersonModal } from '../components/PersonModal';
import { PersonDetail } from '../components/PersonDetail';
import { RelationModal } from '../components/RelationModal';
import { StatsPanel } from '../components/StatsPanel';

export function GenealogyPage() {
  const persons = useStore((s) => s.persons);
  const loadData = useStore((s) => s.loadData);
  const reload = useStore((s) => s.reload);
  const importGedcom = useStore((s) => s.importGedcom);
  const openCreate = useStore((s) => s.openCreate);
  const focusId = useStore((s) => s.focusedPersonId);
  const setFocus = useStore((s) => s.focusPerson);
  const viewMode = useStore((s) => s.viewMode);
  const setViewMode = useStore((s) => s.setViewMode);
  const treeDisplayMode = useStore((s) => s.treeDisplayMode);
  const setTreeDisplayMode = useStore((s) => s.setTreeDisplayMode);
  const showPrivate = useStore((s) => s.showPrivate);
  const toggle = useStore((s) => s.toggleShowPrivate);
  const detailId = useStore((s) => s.detailPersonId);
  const selectDetail = useStore((s) => s.selectDetailPerson);
  const getStats = useStore((s) => s.getStats);
  const trees = useStore((s) => s.trees);
  const currentTreeId = useStore((s) => s.currentTreeId);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [detailPerson, setDetailPerson] = useState<Person | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [relModalOpen, setRelModalOpen] = useState(false);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setDetailPerson(
      detailId ? (persons.find((x) => x.id === detailId) ?? null) : null,
    );
  }, [detailId, persons]);

  const handleSelect = (p: Person) => {
    setFocus(p.id);
    selectDetail(p.id);
  };

  const handleExport = () => {
    const { relations, events } = useStore.getState();
    const data = exportGEDCOM(persons, relations, events);
    const blob = new Blob([data], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arbre.ged';
    a.click();
    URL.revokeObjectURL(url);
    message.success('Export GEDCOM téléchargé');
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const count = await importGedcom(text);
      message.success(`${count} personne(s) importée(s)`);
    } catch (err) {
      message.error((err as Error).message);
    }
    return false;
  };

  const currentTree = trees.find((t) => t.id === currentTreeId);
  const stats = getStats();

  return (
    <ReactFlowProvider>
      <div className="flex h-screen flex-col bg-slate-100">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <PartitionOutlined />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-800">
                {currentTree?.name ?? 'Arbre Généalogique'}
              </h1>
              <p className="text-[11px] text-slate-400">
                {persons.length} membres · {stats.generations} générations
              </p>
            </div>
          </div>
          <div className="mx-2 hidden h-8 w-px bg-slate-200 sm:block" />
          <Segmented
            value={viewMode}
            onChange={(v) => setViewMode(v as ViewMode)}
            options={[
              { label: '🌳 Arbre', value: 'tree' },
              { label: '📋 Liste', value: 'list' },
              { label: '📊 Stats', value: 'stats' },
              { label: '📅 Chrono', value: 'timeline' },
            ]}
          />
          {viewMode === 'tree' && (
            <Segmented
              value={treeDisplayMode}
              onChange={(v) => setTreeDisplayMode(v as TreeDisplayMode)}
              options={[
                { label: 'Complet', value: 'full' },
                { label: 'Ancêtres', value: 'ancestors' },
                { label: 'Descendants', value: 'descendants' },
              ]}
            />
          )}
          <div className="mx-2 hidden h-8 w-px bg-slate-200 sm:block" />
          <Select
            showSearch
            allowClear
            placeholder="Rechercher…"
            className="min-w-[180px]"
            optionFilterProp="label"
            value={focusId || undefined}
            onChange={(id) => {
              setFocus(id || null);
              selectDetail(id || null);
            }}
            options={persons.map((p) => ({
              value: p.id,
              label: `${p.firstName} ${p.lastName}`,
            }))}
          />
          <div className="ml-auto flex items-center gap-2">
            <Tooltip
              title={showPrivate ? 'Masquer privées' : 'Afficher privées'}
            >
              <Button
                icon={showPrivate ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                onClick={toggle}
                type={showPrivate ? 'default' : 'primary'}
              />
            </Tooltip>
            <Tooltip title="Statistiques">
              <Button
                icon={<BarChartOutlined />}
                onClick={() => setStatsOpen(true)}
              />
            </Tooltip>
            <Upload
              accept=".ged,.txt"
              showUploadList={false}
              beforeUpload={handleImport}
            >
              <Tooltip title="Importer GEDCOM">
                <Button icon={<UploadOutlined />} />
              </Tooltip>
            </Upload>
            <Tooltip title="Exporter GEDCOM">
              <Button icon={<DownloadOutlined />} onClick={handleExport} />
            </Tooltip>
            <Tooltip title="Rafraîchir">
              <Button icon={<ReloadOutlined />} onClick={() => void reload()} />
            </Tooltip>
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => openCreate()}
            >
              Ajouter
            </Button>
            <Dropdown
              menu={{
                items: [
                  {
                    key: 'logout',
                    icon: <LogoutOutlined />,
                    label: 'Se déconnecter',
                    onClick: logout,
                  },
                ],
              }}
            >
              <Button icon={<UserOutlined />}>
                {user?.displayName ?? 'Compte'}
              </Button>
            </Dropdown>
          </div>
        </header>

        <main className="relative flex-1 overflow-hidden">
          {viewMode === 'tree' &&
            (persons.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-400">
                <PartitionOutlined className="text-5xl" />
                <p>Aucune personne.</p>
                <Button
                  type="primary"
                  icon={<UserAddOutlined />}
                  onClick={() => openCreate()}
                >
                  Ajouter
                </Button>
              </div>
            ) : (
              <TreeView onSelect={handleSelect} />
            ))}
          {viewMode === 'tree' && persons.length > 0 && (
            <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-3 rounded-lg bg-white/90 px-3 py-2 text-xs shadow-sm">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-sky-500" /> Homme
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-rose-500" /> Femme
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-slate-400" /> Inconnu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-6 rounded bg-amber-400" /> Union
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-6 rounded bg-slate-500" /> Filiation
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-6 rounded border-t-2 border-dashed border-violet-500" />{' '}
                Adoption
              </span>
            </div>
          )}
          {viewMode === 'list' && (
            <ListPanel persons={persons} onSelect={handleSelect} />
          )}
          {viewMode === 'stats' && <StatsInline />}
          {viewMode === 'timeline' && <TimelineInline persons={persons} />}
        </main>
      </div>

      <PersonModal />
      <RelationModal
        open={relModalOpen}
        onClose={() => setRelModalOpen(false)}
      />
      <PersonDetail
        person={detailPerson}
        onClose={() => selectDetail(null)}
        onSelect={handleSelect}
        onAddRelation={() => setRelModalOpen(true)}
      />
      <StatsPanel open={statsOpen} onClose={() => setStatsOpen(false)} />
    </ReactFlowProvider>
  );
}

function ListPanel({
  persons,
  onSelect,
}: {
  persons: Person[];
  onSelect: (p: Person) => void;
}) {
  return (
    <div className="h-full overflow-auto p-4">
      <Table
        dataSource={persons}
        rowKey="id"
        size="small"
        onRow={(r) => ({
          onClick: () => onSelect(r),
          style: { cursor: 'pointer' },
        })}
        columns={[
          {
            title: 'Nom',
            dataIndex: 'lastName',
            sorter: (a, b) => a.lastName.localeCompare(b.lastName),
          },
          { title: 'Prénom', dataIndex: 'firstName' },
          {
            title: 'Genre',
            dataIndex: 'gender',
            render: (g) => (g === 'MALE' ? '♂' : g === 'FEMALE' ? '♀' : '⚧'),
          },
          {
            title: 'Naissance',
            dataIndex: 'birthDate',
            render: (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—'),
          },
          {
            title: 'Décès',
            dataIndex: 'deathDate',
            render: (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—'),
          },
          {
            title: 'Âge',
            render: (_, p) => (age(p) !== null ? `${age(p)} ans` : '—'),
          },
          {
            title: 'Statut',
            render: (_, p) =>
              isAlive(p) ? <Tag color="green">Vivant</Tag> : <Tag>Décédé</Tag>,
          },
          {
            title: 'Privé',
            dataIndex: 'isPrivate',
            render: (v) => (v ? <Tag color="orange">Privé</Tag> : null),
          },
        ]}
      />
    </div>
  );
}

function StatsInline() {
  const s = useStore((st) => st.getStats());
  return (
    <div className="h-full overflow-auto p-4">
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { l: 'Personnes', v: s.total },
          { l: 'Vivants', v: s.living },
          { l: 'Décédés', v: s.deceased },
          { l: 'Générations', v: s.generations },
        ].map((x) => (
          <div
            key={x.l}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center"
          >
            <div className="text-3xl font-bold text-indigo-600">{x.v}</div>
            <div className="text-sm text-slate-500">{x.l}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-2 font-semibold">Genre</h3>
          <div className="flex gap-4">
            <span>♂ {s.genderDistribution.male}</span>
            <span>♀ {s.genderDistribution.female}</span>
            <span>⚧ {s.genderDistribution.unknown}</span>
          </div>
        </div>
        {s.avgLifespan !== null && (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="mb-2 font-semibold">Âge moyen</h3>
            <div className="text-2xl font-bold text-indigo-600">
              {s.avgLifespan} ans
            </div>
          </div>
        )}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="mb-2 font-semibold">Lieux</h3>
          {s.places.slice(0, 5).map((p) => (
            <div key={p.name} className="flex justify-between py-1 text-sm">
              <span>{p.name}</span>
              <span className="font-medium">{p.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TimelineInline({ persons }: { persons: Person[] }) {
  const events = useStore((s) => s.events);
  const all = events
    .filter((e) => e.date)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (all.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <Empty description="Aucun événement" />
      </div>
    );
  }
  const colors: Record<string, string> = {
    BIRTH: 'green',
    DEATH: 'gray',
    MARRIAGE: 'gold',
    DIVORCE: 'red',
    OTHER: 'blue',
  };
  const icons: Record<string, string> = {
    BIRTH: '🎂',
    DEATH: '✝️',
    MARRIAGE: '💍',
    DIVORCE: '💔',
    OTHER: '📌',
  };
  return (
    <div className="h-full overflow-auto p-4">
      <Timeline
        items={all.slice(0, 50).map((e) => {
          const p = persons.find((x) => x.id === e.personId);
          return {
            color: colors[e.type] || 'blue',
            children: (
              <span>
                <strong>
                  {icons[e.type]} {e.type}
                </strong>
                {' — '}
                {e.date ? new Date(e.date).toLocaleDateString('fr-FR') : '?'}
                {p ? ` — ${fullName(p)}` : ''}
                {e.place ? `, ${e.place}` : ''}
              </span>
            ),
          };
        })}
      />
    </div>
  );
}
