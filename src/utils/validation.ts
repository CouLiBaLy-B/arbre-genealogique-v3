import { Person, Relation } from '../types';
export interface ValidationResult { valid: boolean; error?: string; }
export interface ValidationError { field: string; message: string; }

function getParents(personId: string, relations: Relation[]): string[] { return relations.filter(r => r.type === 'PARENT_CHILD' && r.to === personId).map(r => r.from); }
function getSpouses(personId: string, relations: Relation[]): string[] { return relations.filter(r => r.type === 'SPOUSE' && (r.from === personId || r.to === personId)).map(r => (r.from === personId ? r.to : r.from)); }
function getAncestors(personId: string, relations: Relation[]): Set<string> { const a = new Set<string>(); const s = [...getParents(personId, relations)]; while (s.length) { const c = s.pop()!; if (a.has(c)) continue; a.add(c); s.push(...getParents(c, relations)); } return a; }
function getYear(date?: string): number | null { if (!date) return null; const y = new Date(date).getFullYear(); return isNaN(y) ? null : y; }

function areBloodRelated(a: string, b: string, relations: Relation[]): boolean {
  if (a === b) return true;
  const aAnc = getAncestors(a, relations); const bAnc = getAncestors(b, relations);
  if (aAnc.has(b) || bAnc.has(a)) return true;
  for (const anc of aAnc) { if (bAnc.has(anc)) return true; }
  const aParents = new Set(getParents(a, relations));
  if (getParents(b, relations).some(p => aParents.has(p))) return true;
  return false;
}

export function validateRelation(newRelation: Omit<Relation, 'id'>, ctx: { persons: Person[]; relations: Relation[] }): ValidationResult {
  const { persons, relations } = ctx; const { type, from, to } = newRelation;
  const fromPerson = persons.find(p => p.id === from); const toPerson = persons.find(p => p.id === to);
  if (!fromPerson || !toPerson) return { valid: false, error: 'Personne introuvable.' };
  if (from === to) return { valid: false, error: 'Pas d\'auto-relation.' };
  const dup = relations.find(r => r.type === type && ((r.from === from && r.to === to) || (type === 'SPOUSE' && r.from === to && r.to === from)));
  if (dup) return { valid: false, error: 'Relation déjà existante.' };

  if (type === 'PARENT_CHILD') {
    if (getAncestors(from, relations).has(to)) return { valid: false, error: `Cycle : ${toPerson.firstName} est ancêtre de ${fromPerson.firstName}.` };
    if (relations.find(r => r.type === 'PARENT_CHILD' && r.from === to && r.to === from)) return { valid: false, error: `${toPerson.firstName} est déjà parent de ${fromPerson.firstName}.` };
    const ep = getParents(to, relations);
    if (ep.length >= 2 && !ep.includes(from)) { const names = ep.map(id => persons.find(p => p.id === id)).filter(Boolean).map(p => `${p!.firstName} ${p!.lastName}`).join(', '); return { valid: false, error: `${toPerson.firstName} a déjà deux parents (${names}).` }; }
    if (getSpouses(to, relations).includes(from)) return { valid: false, error: `Un parent ne peut pas être conjoint de son enfant.` };
    const pb = getYear(fromPerson.birthDate); const cb = getYear(toPerson.birthDate);
    if (pb !== null && cb !== null) { if (pb >= cb) return { valid: false, error: `Le parent doit être né avant l'enfant.` }; if (cb - pb < 12) return { valid: false, error: `Écart d'âge trop faible (${cb-pb} ans).` }; }
    const pd = getYear(fromPerson.deathDate);
    if (pd !== null && cb !== null && pd < cb - 1) return { valid: false, error: `Parent décédé avant la naissance.` };
  }

  if (type === 'SPOUSE') {
    const existing = relations.filter(r => r.type === 'SPOUSE' && (r.from === from || r.to === from || r.from === to || r.to === to));
    if (existing.find(r => !r.divorceDate)) return { valid: false, error: 'Union déjà engagée non clôturée.' };
    if (areBloodRelated(from, to, relations)) { let label = 'consanguins'; if (getAncestors(from, relations).has(to) || getAncestors(to, relations).has(from)) label = 'ascendant/descendant'; return { valid: false, error: `Mariage impossible : ${label}.` }; }
    const fb = getYear(fromPerson.birthDate); const td = getYear(toPerson.deathDate); const tb = getYear(toPerson.birthDate); const fd = getYear(fromPerson.deathDate);
    if (fb !== null && td !== null && fb > td) return { valid: false, error: 'Conjoint décédé avant la naissance.' };
    if (tb !== null && fd !== null && tb > fd) return { valid: false, error: 'Conjoint décédé avant la naissance.' };
  }
  return { valid: true };
}

export function validatePersonForm(subject: Partial<Person>, _allPersons: Person[]): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!subject.firstName?.trim()) errors.push({ field: 'firstName', message: 'Prénom obligatoire.' });
  else if (subject.firstName.length > 100) errors.push({ field: 'firstName', message: 'Max 100 caractères.' });
  if (!subject.lastName?.trim()) errors.push({ field: 'lastName', message: 'Nom obligatoire.' });
  else if (subject.lastName.length > 100) errors.push({ field: 'lastName', message: 'Max 100 caractères.' });
  if (subject.birthDate && subject.deathDate && new Date(subject.deathDate) <= new Date(subject.birthDate)) errors.push({ field: 'deathDate', message: 'Décès > naissance.' });
  if (subject.birthDate && new Date(subject.birthDate) > new Date()) errors.push({ field: 'birthDate', message: 'Date future impossible.' });
  if (subject.deathDate && new Date(subject.deathDate) > new Date()) errors.push({ field: 'deathDate', message: 'Date future impossible.' });
  return errors;
}

export function validatePersonDates(birthDate?: string, deathDate?: string): ValidationResult {
  const b = getYear(birthDate); const d = getYear(deathDate); const cy = new Date().getFullYear();
  if (b !== null && b > cy) return { valid: false, error: 'Naissance future.' };
  if (d !== null && d > cy) return { valid: false, error: 'Décès futur.' };
  if (b !== null && d !== null && d < b) return { valid: false, error: 'Décès avant naissance.' };
  if (b !== null && d !== null && d - b > 122) return { valid: false, error: 'Durée de vie excessive (122 ans).' };
  return { valid: true };
}

export function validatePhoto(file: File): ValidationError | null {
  if (file.size > 10 * 1024 * 1024) return { field: 'photo', message: 'Max 10 Mo.' };
  if (!['image/jpeg','image/png','image/gif','image/webp'].includes(file.type)) return { field: 'photo', message: 'Format non supporté.' };
  return null;
}
