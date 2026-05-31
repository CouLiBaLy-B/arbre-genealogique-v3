import { Person, Relation, TreeStats, ParentRelationType, UnionStatus } from '../types';

export const fullName = (p: Person) => `${p.firstName} ${p.lastName}`;
export const initials = (p: Person) => `${p.firstName?.[0] || ''}${p.lastName?.[0] || ''}`.toUpperCase();
export const year = (date?: string) => (date ? new Date(date).getFullYear() : null);
export const lifespan = (p: Person) => { const b = year(p.birthDate); const d = year(p.deathDate); if (b && d) return `${b} – ${d}`; if (b) return `${b} –`; if (d) return `† ${d}`; return ''; };
export const age = (p: Person): number | null => { if (!p.birthDate) return null; const end = p.deathDate ? new Date(p.deathDate) : new Date(); const birth = new Date(p.birthDate); let a = end.getFullYear() - birth.getFullYear(); const m = end.getMonth() - birth.getMonth(); if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) a--; return a; };
export const isAlive = (p: Person) => !p.deathDate;
export const pairKey = (a: string, b: string) => [a, b].sort().join('__');

export const getChildren = (relations: Relation[], id: string) => relations.filter(r => r.type === 'PARENT_CHILD' && r.from === id).map(r => r.to);
export const getParents = (relations: Relation[], id: string) => relations.filter(r => r.type === 'PARENT_CHILD' && r.to === id).map(r => r.from);
export const getSpouses = (relations: Relation[], id: string) => relations.filter(r => r.type === 'SPOUSE' && (r.from === id || r.to === id)).map(r => (r.from === id ? r.to : r.from));
export const getSpouseRelation = (relations: Relation[], id: string) => relations.find(r => r.type === 'SPOUSE' && (r.from === id || r.to === id));
export const getSiblings = (relations: Relation[], personId: string): string[] => { const parents = getParents(relations, personId); if (parents.length === 0) return []; const sibIds = new Set<string>(); parents.forEach(pid => { getChildren(relations, pid).forEach(cid => { if (cid !== personId) sibIds.add(cid); }); }); return [...sibIds]; };
export const getAncestorIds = (relations: Relation[], id: string): Set<string> => { const result = new Set<string>(); const stack = [...getParents(relations, id)]; while (stack.length) { const cur = stack.pop()!; if (result.has(cur)) continue; result.add(cur); stack.push(...getParents(relations, cur)); } return result; };
export const getDescendantIds = (relations: Relation[], id: string): Set<string> => { const result = new Set<string>(); const stack = [...getChildren(relations, id)]; while (stack.length) { const cur = stack.pop()!; if (result.has(cur)) continue; result.add(cur); stack.push(...getChildren(relations, cur)); } return result; };

export const parentRelationShortLabel = (type?: ParentRelationType): string => { switch (type) { case 'ADOPTIVE': return 'Adoptif'; case 'STEP': return 'Recomposé'; case 'UNKNOWN': return 'À confirmer'; case 'BIOLOGICAL': default: return 'Biologique'; } };
export const unionStatusLabel = (status?: UnionStatus): string => { switch (status) { case 'MARRIED': return 'Mariage'; case 'PARTNERSHIP': return 'Union libre'; case 'DIVORCED': return 'Divorce'; case 'SEPARATED': return 'Séparation'; case 'UNKNOWN': default: return 'Union'; } };

export const computeStats = (persons: Person[], relations: Relation[]): TreeStats => {
  const living = persons.filter(isAlive).length;
  const deceased = persons.length - living;
  const ages = persons.filter(p => p.deathDate).map(p => age(p)).filter((a): a is number => a !== null);
  const avgLifespan = ages.length ? Math.round(ages.reduce((s, a) => s + a, 0) / ages.length) : null;
  const depth = (id: string): number => { let d = 0; const parents = getParents(relations, id); if (parents.length === 0) return d; return 1 + Math.max(...parents.map(pid => depth(pid))); };
  const generations = persons.length ? Math.max(...persons.map(p => depth(p.id))) + 1 : 0;
  const male = persons.filter(p => p.gender === 'MALE').length;
  const female = persons.filter(p => p.gender === 'FEMALE').length;
  const unknown = persons.filter(p => p.gender === 'UNKNOWN').length;
  const placeMap = new Map<string, number>();
  persons.forEach(p => { if (p.birthPlace) placeMap.set(p.birthPlace, (placeMap.get(p.birthPlace) || 0) + 1); });
  const places = Array.from(placeMap.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const sorted = [...persons].sort((a, b) => { const aAge = age(a); const bAge = age(b); if (aAge === null && bAge === null) return 0; if (aAge === null) return 1; if (bAge === null) return -1; return bAge - aAge; });
  return { total: persons.length, living, deceased, generations, avgLifespan, genderDistribution: { male, female, unknown }, oldestPerson: sorted[0] || null, youngestPerson: sorted[sorted.length - 1] || null, places };
};
