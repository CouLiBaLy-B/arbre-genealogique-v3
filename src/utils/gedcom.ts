import type { Person, Relation, FamilyEvent } from '@shared/types';

// Dérive des ids temporaires internes à partir des xref GEDCOM (@I123@, @F4@).
// On préfixe sans altérer le xref (contrairement à un fragile `.replace('I',…)`
// qui corromprait tout id contenant la lettre). Ces ids restent cohérents entre
// personnes et relations ; le backend les remappe ensuite atomiquement.
const indiId = (xref: string) => `indi-${xref}`;
const famId = (xref: string) => `fam-${xref}`;

export function exportGEDCOM(
  persons: Person[],
  relations: Relation[],
  _events: FamilyEvent[],
): string {
  const lines: string[] = [];
  lines.push(
    '0 HEAD',
    '1 SOUR ArbreGenealogique',
    '2 VERS 2.0',
    '1 GEDC',
    '2 VERS 5.5.1',
    '2 FORM LINEAGE-LINKED',
    '1 CHAR UTF-8',
    '',
  );
  persons.forEach((p) => {
    lines.push(
      `0 @I${p.id}@ INDI`,
      `1 NAME ${p.firstName} /${p.lastName}/`,
      `1 SEX ${p.gender === 'MALE' ? 'M' : p.gender === 'FEMALE' ? 'F' : 'U'}`,
    );
    if (p.birthDate) {
      lines.push('1 BIRT', `2 DATE ${fmtGedDate(p.birthDate)}`);
      if (p.birthPlace) lines.push(`2 PLAC ${p.birthPlace}`);
    }
    if (p.deathDate) {
      lines.push('1 DEAT', `2 DATE ${fmtGedDate(p.deathDate)}`);
      if (p.deathPlace) lines.push(`2 PLAC ${p.deathPlace}`);
    }
    if (p.profession) lines.push(`1 OCCU ${p.profession}`);
    if (p.biography) lines.push(`1 NOTE ${p.biography}`);
    const srel = relations.find(
      (r) => r.type === 'SPOUSE' && (r.from === p.id || r.to === p.id),
    );
    if (srel) lines.push(`1 FAMS @F${srel.id}@`);
    const prels = relations.filter(
      (r) => r.type === 'PARENT_CHILD' && r.to === p.id,
    );
    if (prels.length > 0) {
      const pids = prels.map((r) => r.from);
      const fam = relations.find(
        (r) =>
          r.type === 'SPOUSE' && pids.includes(r.from) && pids.includes(r.to),
      );
      if (fam) lines.push(`1 FAMC @F${fam.id}@`);
    }
    lines.push('');
  });
  relations
    .filter((r) => r.type === 'SPOUSE')
    .forEach((r) => {
      lines.push(`0 @F${r.id}@ FAM`);
      const fp = persons.find((p) => p.id === r.from);
      const tp = persons.find((p) => p.id === r.to);
      if (fp?.gender === 'MALE' || tp?.gender === 'FEMALE') {
        lines.push(`1 HUSB @I${r.from}@`, `1 WIFE @I${r.to}@`);
      } else {
        lines.push(`1 HUSB @I${r.to}@`, `1 WIFE @I${r.from}@`);
      }
      if (r.marriageDate) {
        lines.push('1 MARR', `2 DATE ${fmtGedDate(r.marriageDate)}`);
      }
      const crs = relations.filter(
        (cr) =>
          cr.type === 'PARENT_CHILD' &&
          (cr.from === r.from || cr.from === r.to),
      );
      const cids = new Set<string>();
      crs.forEach((cr) => cids.add(cr.to));
      cids.forEach((cid) => lines.push(`1 CHIL @I${cid}@`));
      lines.push('');
    });
  lines.push('0 TRLR');
  return lines.join('\n');
}

export function importGEDCOM(text: string): {
  persons: Person[];
  relations: Relation[];
} {
  const lines = text.split('\n').map((l) => l.trim());
  const persons: Person[] = [];
  const families: {
    id: string;
    husbId?: string;
    wifeId?: string;
    childIds: string[];
    marriageDate?: string;
  }[] = [];
  let cur: Partial<Person> & { gid?: string } = {};
  let fam: (typeof families)[0] | null = null;
  let ctx = '';
  let sub = '';

  lines.forEach((line) => {
    if (!line || line[0] === undefined) return;
    const level = parseInt(line[0]);
    const rest = line.slice(2);
    if (level === 0) {
      if (ctx === 'INDI' && cur.gid) persons.push(buildP(cur));
      if (ctx === 'FAM' && fam) families.push(fam);
      if (rest.includes('INDI')) {
        const m = line.match(/@(.+?)@/);
        cur = { gid: m?.[1] ? indiId(m[1]) : undefined };
        ctx = 'INDI';
        sub = '';
      } else if (rest.includes('FAM')) {
        const m = line.match(/@(.+?)@/);
        fam = {
          id: m?.[1] ? famId(m[1]) : `fam-${persons.length}`,
          childIds: [],
        };
        ctx = 'FAM';
        sub = '';
      } else ctx = '';
      return;
    }
    if (ctx === 'INDI') {
      if (level === 1) {
        if (rest.startsWith('NAME')) {
          const n = rest.replace('NAME ', '');
          const p = n.split('/').map((s) => s.trim());
          cur.firstName = p[0] || 'Inconnu';
          cur.lastName = (p[1] || '').replace(/\//g, '').trim() || 'Inconnu';
        } else if (rest.startsWith('SEX')) {
          const s = rest.replace('SEX ', '').trim();
          cur.gender = s === 'M' ? 'MALE' : s === 'F' ? 'FEMALE' : 'UNKNOWN';
        } else if (rest === 'BIRT') sub = 'BIRT';
        else if (rest === 'DEAT') sub = 'DEAT';
        else if (rest.startsWith('OCCU'))
          cur.profession = rest.replace('OCCU ', '');
        else if (rest.startsWith('NOTE'))
          cur.biography = rest.replace('NOTE ', '');
        else sub = '';
      } else if (level === 2) {
        if (rest.startsWith('DATE')) {
          const d = parseGedDate(rest.replace('DATE ', ''));
          if (sub === 'BIRT') cur.birthDate = d;
          if (sub === 'DEAT') cur.deathDate = d;
        } else if (rest.startsWith('PLAC')) {
          const p = rest.replace('PLAC ', '');
          if (sub === 'BIRT') cur.birthPlace = p;
          if (sub === 'DEAT') cur.deathPlace = p;
        }
      }
    }
    if (ctx === 'FAM' && fam) {
      if (level === 1) {
        if (rest.startsWith('HUSB')) {
          const m = rest.match(/@(.+?)@/);
          fam.husbId = m?.[1] ? indiId(m[1]) : undefined;
        } else if (rest.startsWith('WIFE')) {
          const m = rest.match(/@(.+?)@/);
          fam.wifeId = m?.[1] ? indiId(m[1]) : undefined;
        } else if (rest.startsWith('CHIL')) {
          const m = rest.match(/@(.+?)@/);
          if (m) fam.childIds.push(indiId(m[1]));
        } else if (rest === 'MARR') sub = 'MARR';
      } else if (level === 2 && sub === 'MARR' && rest.startsWith('DATE'))
        fam.marriageDate = parseGedDate(rest.replace('DATE ', ''));
    }
  });
  if (ctx === 'INDI' && cur.gid) persons.push(buildP(cur));
  if (ctx === 'FAM' && fam) families.push(fam);

  const relations: Relation[] = [];
  families.forEach((f) => {
    if (f.husbId && f.wifeId)
      relations.push({
        id: `rel-spouse-${f.id}`,
        type: 'SPOUSE',
        from: f.husbId,
        to: f.wifeId,
        marriageDate: f.marriageDate,
        unionStatus: f.marriageDate ? 'MARRIED' : 'UNKNOWN',
      });
    f.childIds.forEach((cid) => {
      if (f.husbId)
        relations.push({
          id: `rel-pc-${f.husbId}-${cid}`,
          type: 'PARENT_CHILD',
          from: f.husbId,
          to: cid,
          parentRelationType: 'BIOLOGICAL',
        });
      if (f.wifeId)
        relations.push({
          id: `rel-pc-${f.wifeId}-${cid}`,
          type: 'PARENT_CHILD',
          from: f.wifeId,
          to: cid,
          parentRelationType: 'BIOLOGICAL',
        });
    });
  });
  return { persons, relations };
}

function buildP(ind: Partial<Person> & { gid?: string }): Person {
  return {
    id: ind.gid || `p-${Date.now()}`,
    firstName: ind.firstName || 'Inconnu',
    lastName: ind.lastName || 'Inconnu',
    gender: (ind.gender as Person['gender']) || 'UNKNOWN',
    birthDate: ind.birthDate,
    deathDate: ind.deathDate,
    birthPlace: ind.birthPlace,
    deathPlace: ind.deathPlace,
    profession: ind.profession,
    biography: ind.biography,
    isPrivate: false,
    photos: [],
  };
}

function fmtGedDate(iso: string): string {
  const d = new Date(iso);
  const months = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function parseGedDate(gd: string): string | undefined {
  const months: Record<string, string> = {
    JAN: '01',
    FEB: '02',
    MAR: '03',
    APR: '04',
    MAY: '05',
    JUN: '06',
    JUL: '07',
    AUG: '08',
    SEP: '09',
    OCT: '10',
    NOV: '11',
    DEC: '12',
  };
  const p = gd.trim().split(' ');
  if (p.length === 3 && months[p[1]])
    return `${p[2]}-${months[p[1]]}-${p[0].padStart(2, '0')}`;
  if (p.length === 2 && months[p[0]]) return `${p[1]}-${months[p[0]]}-01`;
  if (p.length === 1 && /^\d{4}$/.test(p[0])) return `${p[0]}-01-01`;
  return undefined;
}
