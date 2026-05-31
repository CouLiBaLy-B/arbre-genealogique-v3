import { useEffect, useState } from 'react';
import { ConfigProvider, Select, Segmented, Button, Tooltip, message, Upload, Table, Tag, Timeline, Empty } from 'antd';
import frFR from 'antd/locale/fr_FR';
import { UserAddOutlined, BarChartOutlined, DownloadOutlined, UploadOutlined, ReloadOutlined, EyeOutlined, EyeInvisibleOutlined, PartitionOutlined } from '@ant-design/icons';
import { ReactFlowProvider } from '@xyflow/react';
import { useStore } from './store';
import { Person } from './types';
import { api } from './api/client';
import { TreeView } from './components/TreeView';
import { PersonModal } from './components/PersonModal';
import { PersonDetail } from './components/PersonDetail';
import { RelationModal } from './components/RelationModal';
import { StatsPanel } from './components/StatsPanel';
import { fullName, age, isAlive } from './utils/genealogy';
import { exportGEDCOM, importGEDCOM } from './utils/gedcom';

function App() {
  const persons = useStore(s => s.persons);
  const loadData = useStore(s => s.loadData);
  const openCreate = useStore(s => s.openCreate);
  const focusId = useStore(s => s.focusedPersonId);
  const setFocus = useStore(s => s.focusPerson);
  const viewMode = useStore(s => s.viewMode);
  const setViewMode = useStore(s => s.setViewMode);
  const treeDisplayMode = useStore(s => s.treeDisplayMode);
  const setTreeDisplayMode = useStore(s => s.setTreeDisplayMode);
  const showPrivate = useStore(s => s.showPrivate);
  const toggle = useStore(s => s.toggleShowPrivate);
  const resetDemo = useStore(s => s.resetDemo);
  const detailId = useStore(s => s.detailPersonId);
  const selectDetail = useStore(s => s.selectDetailPerson);
  const getStats = useStore(s => s.getStats);

  const [detailPerson, setDetailPerson] = useState<Person | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [relModalOpen, setRelModalOpen] = useState(false);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (detailId) { const p = persons.find(x => x.id === detailId); setDetailPerson(p || null); }
  }, [detailId, persons]);

  const handleSelect = (p: Person) => { setFocus(p.id); selectDetail(p.id); };
  const handleExport = () => {
    const data = exportGEDCOM(persons, useStore.getState().relations, useStore.getState().events);
    const blob = new Blob([data], { type: 'text/plain' }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'arbre.ged'; a.click(); URL.revokeObjectURL(url);
    message.success('Export GEDCOM téléchargé');
  };
  const handleImport = async (file: File) => {
    const text = await file.text();
    const result = importGEDCOM(text);
    result.persons.forEach(p => api.createPerson(p));
    result.relations.forEach(r => api.addRelation(r));
    loadData(); message.success(`${result.persons.length} personne(s) importée(s)`);
    return false;
  };

  const stats = getStats();

  return (
    <ConfigProvider locale={frFR} theme={{ token: { colorPrimary: '#6366f1', borderRadius: 8 } }}>
      <ReactFlowProvider>
        <div className="flex h-screen flex-col bg-slate-100">
          <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white"><PartitionOutlined /></div>
              <div><h1 className="text-base font-bold text-slate-800">Arbre Généalogique</h1><p className="text-[11px] text-slate-400">{persons.length} membres · {stats.generations} générations</p></div>
            </div>
            <div className="mx-2 hidden h-8 w-px bg-slate-200 sm:block" />
            <Segmented value={viewMode} onChange={(v) => setViewMode(v as any)} options={[{ label: '🌳 Arbre', value: 'tree' }, { label: '📋 Liste', value: 'list' }, { label: '📊 Stats', value: 'stats' }, { label: '📅 Chrono', value: 'timeline' }]} />
            {viewMode === 'tree' && <Segmented value={treeDisplayMode} onChange={(v) => setTreeDisplayMode(v as any)} options={[{ label: 'Complet', value: 'full' }, { label: 'Ancêtres', value: 'ancestors' }, { label: 'Descendants', value: 'descendants' }]} />}
            <div className="mx-2 hidden h-8 w-px bg-slate-200 sm:block" />
            <Select showSearch allowClear placeholder="Rechercher…" className="min-w-[180px]" optionFilterProp="label" value={focusId || undefined} onChange={(id) => { setFocus(id || null); selectDetail(id || null); }} options={persons.map(p => ({ value: p.id, label: `${p.firstName} ${p.lastName}` }))} />
            <div className="ml-auto flex items-center gap-2">
              <Tooltip title={showPrivate ? 'Masquer privées' : 'Afficher privées'}><Button icon={showPrivate ? <EyeOutlined /> : <EyeInvisibleOutlined />} onClick={toggle} type={showPrivate ? 'default' : 'primary'} /></Tooltip>
              <Tooltip title="Stats"><Button icon={<BarChartOutlined />} onClick={() => setStatsOpen(true)} /></Tooltip>
              <Upload accept=".ged,.txt" showUploadList={false} beforeUpload={handleImport}><Tooltip title="Importer GEDCOM"><Button icon={<UploadOutlined />} /></Tooltip></Upload>
              <Tooltip title="Exporter GEDCOM"><Button icon={<DownloadOutlined />} onClick={handleExport} /></Tooltip>
              <Tooltip title="Réinitialiser"><Button icon={<ReloadOutlined />} onClick={() => { resetDemo(); selectDetail(null); setFocus(null); message.info('Démo réinitialisée'); }} /></Tooltip>
              <Button type="primary" icon={<UserAddOutlined />} onClick={() => openCreate()}>Ajouter</Button>
            </div>
          </header>

          <main className="relative flex-1 overflow-hidden">
            {viewMode === 'tree' && (persons.length === 0 ? <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-400"><PartitionOutlined className="text-5xl" /><p>Aucune personne.</p><Button type="primary" icon={<UserAddOutlined />} onClick={() => openCreate()}>Ajouter</Button></div> : <TreeView onSelect={handleSelect} />)}
            {viewMode === 'tree' && persons.length > 0 && <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-3 rounded-lg bg-white/90 px-3 py-2 text-xs shadow-sm"><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-sky-500" /> Homme</span><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-rose-500" /> Femme</span><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-slate-400" /> Inconnu</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-6 rounded bg-amber-400" /> Union</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-6 rounded bg-slate-500" /> Filiation</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-6 rounded border-t-2 border-dashed border-violet-500" /> Adoption</span></div>}
            {viewMode === 'list' && <ListPanel persons={persons} onSelect={handleSelect} />}
            {viewMode === 'stats' && <StatsInline />}
            {viewMode === 'timeline' && <TimelineInline persons={persons} />}
          </main>
        </div>
        <PersonModal />
        <RelationModal open={relModalOpen} onClose={() => setRelModalOpen(false)} />
        <PersonDetail person={detailPerson} onClose={() => selectDetail(null)} onSelect={handleSelect} onAddRelation={() => setRelModalOpen(true)} />
        <StatsPanel open={statsOpen} onClose={() => setStatsOpen(false)} />
      </ReactFlowProvider>
    </ConfigProvider>
  );
}

function ListPanel({ persons, onSelect }: { persons: Person[]; onSelect: (p: Person) => void }) {
  return <div className="h-full overflow-auto p-4"><Table dataSource={persons} rowKey="id" size="small" onRow={(r) => ({ onClick: () => onSelect(r), style: { cursor: 'pointer' } })} columns={[{ title: 'Nom', dataIndex: 'lastName', sorter: (a,b) => a.lastName.localeCompare(b.lastName) }, { title: 'Prénom', dataIndex: 'firstName' }, { title: 'Genre', dataIndex: 'gender', render: (g) => g === 'MALE' ? '♂' : g === 'FEMALE' ? '♀' : '⚧' }, { title: 'Naissance', dataIndex: 'birthDate', render: (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—' }, { title: 'Décès', dataIndex: 'deathDate', render: (d) => d ? new Date(d).toLocaleDateString('fr-FR') : '—' }, { title: 'Âge', render: (_, p) => age(p) !== null ? `${age(p)} ans` : '—' }, { title: 'Statut', render: (_, p) => isAlive(p) ? <Tag color="green">Vivant</Tag> : <Tag>Décédé</Tag> }, { title: 'Privé', dataIndex: 'isPrivate', render: (v) => v ? <Tag color="orange">Privé</Tag> : null }]} /></div>;
}

function StatsInline() { const s = useStore(st => st.getStats()); return <div className="h-full overflow-auto p-4"><div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">{[{l:'Personnes',v:s.total},{l:'Vivants',v:s.living},{l:'Décédés',v:s.deceased},{l:'Générations',v:s.generations}].map(x => <div key={x.l} className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center"><div className="text-3xl font-bold text-indigo-600">{x.v}</div><div className="text-sm text-slate-500">{x.l}</div></div>)}</div><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold mb-2">Genre</h3><div className="flex gap-4"><span>♂ {s.genderDistribution.male}</span><span>♀ {s.genderDistribution.female}</span><span>⚧ {s.genderDistribution.unknown}</span></div></div>{s.avgLifespan !== null && <div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold mb-2">Âge moyen</h3><div className="text-2xl font-bold text-indigo-600">{s.avgLifespan} ans</div></div>}<div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold mb-2">Lieux</h3>{s.places.slice(0,5).map(p => <div key={p.name} className="flex justify-between text-sm py-1"><span>{p.name}</span><span className="font-medium">{p.count}</span></div>)}</div></div></div>; }

function TimelineInline({ persons }: { persons: Person[] }) {
  const events = useStore(s => s.events);
  const all = events.filter(e => e.date).sort((a,b) => (a.date||'').localeCompare(b.date||''));
  if (all.length === 0) return <div className="flex h-full items-center justify-center"><Empty description="Aucun événement" /></div>;
  return <div className="h-full overflow-auto p-4"><Timeline items={all.slice(0,50).map(e => { const p = persons.find(x => x.id === e.personId); const icons: Record<string,string> = { BIRTH:'🎂', DEATH:'✝️', MARRIAGE:'💍', DIVORCE:'💔', OTHER:'📌' }; const colors: Record<string,string> = { BIRTH:'green', DEATH:'gray', MARRIAGE:'gold', DIVORCE:'red', OTHER:'blue' }; return { color: (colors[e.type]||'blue') as any, children: <span><strong>{icons[e.type]} {e.type}</strong>{' — '}{e.date ? new Date(e.date).toLocaleDateString('fr-FR') : '?'}{p ? ` — ${fullName(p)}` : ''}{e.place ? `, ${e.place}` : ''}</span> }; })} /></div>;
}

export default App;
