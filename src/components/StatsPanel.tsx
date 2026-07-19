import { Modal, Button } from 'antd';
import { useStore } from '../store';
interface Props {
  open: boolean;
  onClose: () => void;
}
export const StatsPanel = ({ open, onClose }: Props) => {
  const s = useStore((st) => st.getStats());
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="Statistiques"
      footer={<Button onClick={onClose}>Fermer</Button>}
      width={520}
    >
      <div className="grid grid-cols-2 gap-4">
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
            <div className="text-2xl font-bold text-slate-800">{x.v}</div>
            <div className="text-sm text-slate-500">{x.l}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between py-1">
          <span>♂ Hommes</span>
          <span className="font-medium">{s.genderDistribution.male}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>♀ Femmes</span>
          <span className="font-medium">{s.genderDistribution.female}</span>
        </div>
        <div className="flex justify-between py-1">
          <span>⚧ Inconnus</span>
          <span className="font-medium">{s.genderDistribution.unknown}</span>
        </div>
        {s.avgLifespan !== null && (
          <div className="flex justify-between py-1">
            <span>⏳ Âge moyen</span>
            <span className="font-medium">{s.avgLifespan} ans</span>
          </div>
        )}
      </div>
      {s.places.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-sm font-semibold">Lieux de naissance</h4>
          {s.places.slice(0, 6).map((p) => (
            <div key={p.name} className="flex justify-between text-sm py-1">
              <span>{p.name}</span>
              <span className="font-medium">{p.count}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};
