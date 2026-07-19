// Jeu de données de démonstration — famille Durand sur 5 générations.
// Utilisé pour amorcer le premier arbre d'un nouvel utilisateur (backend)
// et par la commande de seed.

import type { Person, Relation, FamilyEvent } from './types';

export const demoPersons: Person[] = [
  { id: 'p1', firstName: 'Henri', lastName: 'Durand', gender: 'MALE', birthDate: '1920-03-15', deathDate: '1998-11-02', birthPlace: 'Lyon, France', profession: 'Charpentier', biography: 'Patriarche de la famille Durand.', isPrivate: false, photos: [] },
  { id: 'p2', firstName: 'Marguerite', lastName: 'Moreau', gender: 'FEMALE', birthDate: '1924-07-22', deathDate: '2005-04-18', birthPlace: 'Grenoble, France', profession: 'Institutrice', isPrivate: false, photos: [] },
  { id: 'p3', firstName: 'Jean', lastName: 'Durand', gender: 'MALE', birthDate: '1948-01-10', birthPlace: 'Lyon, France', profession: 'Ingénieur', isPrivate: false, photos: [] },
  { id: 'p4', firstName: 'Claire', lastName: 'Martin', gender: 'FEMALE', birthDate: '1950-05-30', birthPlace: 'Marseille, France', profession: 'Médecin', isPrivate: false, photos: [] },
  { id: 'p5', firstName: 'Sophie', lastName: 'Durand', gender: 'FEMALE', birthDate: '1952-09-12', birthPlace: 'Lyon, France', profession: 'Artiste peintre', isPrivate: false, photos: [] },
  { id: 'p6', firstName: 'Pierre', lastName: 'Durand', gender: 'MALE', birthDate: '1955-03-22', birthPlace: 'Lyon, France', profession: 'Agriculteur', isPrivate: false, photos: [] },
  { id: 'p7', firstName: 'Lucas', lastName: 'Durand', gender: 'MALE', birthDate: '1978-04-25', birthPlace: 'Paris, France', profession: 'Architecte', isPrivate: false, photos: [] },
  { id: 'p8', firstName: 'Emma', lastName: 'Durand', gender: 'FEMALE', birthDate: '1981-12-03', birthPlace: 'Paris, France', profession: 'Avocate', isPrivate: false, photos: [] },
  { id: 'p9', firstName: 'Thomas', lastName: 'Durand', gender: 'MALE', birthDate: '1980-07-14', birthPlace: 'Lyon, France', profession: 'Vétérinaire', isPrivate: false, photos: [] },
  { id: 'p10', firstName: 'Julie', lastName: 'Petit', gender: 'FEMALE', birthDate: '1983-11-08', birthPlace: 'Annecy, France', profession: 'Pharmacienne', isPrivate: false, photos: [] },
  { id: 'p11', firstName: 'Léa', lastName: 'Durand', gender: 'FEMALE', birthDate: '2010-06-18', birthPlace: 'Lyon, France', isPrivate: true, photos: [] },
  { id: 'p12', firstName: 'Tom', lastName: 'Durand', gender: 'MALE', birthDate: '2013-02-09', birthPlace: 'Lyon, France', isPrivate: true, photos: [] },
  { id: 'p13', firstName: 'Chloé', lastName: 'Durand', gender: 'FEMALE', birthDate: '2008-09-30', birthPlace: 'Paris, France', isPrivate: true, photos: [] },
  { id: 'p14', firstName: 'Hugo', lastName: 'Durand', gender: 'MALE', birthDate: '2012-05-12', birthPlace: 'Lyon, France', isPrivate: true, photos: [] },
  { id: 'p15', firstName: 'Camille', lastName: 'Durand', gender: 'FEMALE', birthDate: '2015-01-20', birthPlace: 'Lyon, France', isPrivate: true, photos: [] },
  { id: 'p16', firstName: 'Noah', lastName: 'Durand', gender: 'MALE', birthDate: '2033-04-08', birthPlace: 'Lyon, France', isPrivate: true, photos: [] },
  { id: 'p17', firstName: 'Marc', lastName: 'Leroy', gender: 'MALE', birthDate: '1950-11-15', birthPlace: 'Dijon, France', profession: 'Musicien', isPrivate: false, photos: [] },
  { id: 'p18', firstName: 'Alice', lastName: 'Leroy', gender: 'FEMALE', birthDate: '1985-04-03', birthPlace: 'Lyon, France', profession: 'Danseuse', isPrivate: false, photos: [] },
  { id: 'p19', firstName: 'Nathalie', lastName: 'Roux', gender: 'FEMALE', birthDate: '1958-06-10', birthPlace: 'St-Étienne, France', profession: 'Infirmière', isPrivate: false, photos: [] },
  { id: 'p20', firstName: 'Antoine', lastName: 'Durand', gender: 'MALE', birthDate: '1990-02-28', birthPlace: 'Lyon, France', profession: 'Développeur', isPrivate: false, photos: [] },
  { id: 'p21', firstName: 'Inès', lastName: 'Durand', gender: 'FEMALE', birthDate: '1993-08-17', birthPlace: 'Lyon, France', profession: 'Graphiste', isPrivate: false, photos: [] },
];

export const demoRelations: Relation[] = [
  { id: 'r-s1', type: 'SPOUSE', from: 'p1', to: 'p2', marriageDate: '1946-06-12', unionStatus: 'MARRIED' },
  { id: 'r-s2', type: 'SPOUSE', from: 'p3', to: 'p4', marriageDate: '1974-09-07', unionStatus: 'MARRIED' },
  { id: 'r-s3', type: 'SPOUSE', from: 'p7', to: 'p10', marriageDate: '2005-06-25', unionStatus: 'MARRIED' },
  { id: 'r-s4', type: 'SPOUSE', from: 'p5', to: 'p17', marriageDate: '1980-03-14', divorceDate: '1995-11-30', unionStatus: 'DIVORCED' },
  { id: 'r-s5', type: 'SPOUSE', from: 'p6', to: 'p19', marriageDate: '1982-08-10', unionStatus: 'MARRIED' },
  { id: 'r-p1', type: 'PARENT_CHILD', from: 'p1', to: 'p3', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p2', type: 'PARENT_CHILD', from: 'p2', to: 'p3', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p3', type: 'PARENT_CHILD', from: 'p1', to: 'p5', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p4', type: 'PARENT_CHILD', from: 'p2', to: 'p5', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p5', type: 'PARENT_CHILD', from: 'p1', to: 'p6', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p6', type: 'PARENT_CHILD', from: 'p2', to: 'p6', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p7', type: 'PARENT_CHILD', from: 'p3', to: 'p7', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p8', type: 'PARENT_CHILD', from: 'p4', to: 'p7', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p9', type: 'PARENT_CHILD', from: 'p3', to: 'p8', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p10', type: 'PARENT_CHILD', from: 'p4', to: 'p8', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p11', type: 'PARENT_CHILD', from: 'p5', to: 'p18', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p12', type: 'PARENT_CHILD', from: 'p17', to: 'p18', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p13', type: 'PARENT_CHILD', from: 'p6', to: 'p20', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p14', type: 'PARENT_CHILD', from: 'p19', to: 'p20', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p15', type: 'PARENT_CHILD', from: 'p6', to: 'p21', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p16', type: 'PARENT_CHILD', from: 'p19', to: 'p21', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p17', type: 'PARENT_CHILD', from: 'p7', to: 'p11', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p18', type: 'PARENT_CHILD', from: 'p10', to: 'p11', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p19', type: 'PARENT_CHILD', from: 'p7', to: 'p12', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p20', type: 'PARENT_CHILD', from: 'p10', to: 'p12', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p21', type: 'PARENT_CHILD', from: 'p8', to: 'p13', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p22', type: 'PARENT_CHILD', from: 'p9', to: 'p14', parentRelationType: 'BIOLOGICAL' },
  { id: 'r-p23', type: 'PARENT_CHILD', from: 'p9', to: 'p15', parentRelationType: 'ADOPTIVE' },
  { id: 'r-p24', type: 'PARENT_CHILD', from: 'p13', to: 'p16', parentRelationType: 'BIOLOGICAL' },
];

export const demoEvents: FamilyEvent[] = [
  { id: 'e1', personId: 'p1', type: 'BIRTH', date: '1920-03-15', place: 'Lyon, France', description: 'Naissance de Henri' },
  { id: 'e2', personId: 'p1', type: 'MARRIAGE', date: '1946-06-12', place: 'Lyon, France', description: 'Mariage avec Marguerite Moreau' },
  { id: 'e3', personId: 'p1', type: 'DEATH', date: '1998-11-02', place: 'Lyon, France', description: 'Décès de Henri' },
  { id: 'e4', personId: 'p7', type: 'BIRTH', date: '1978-04-25', place: 'Paris, France', description: 'Naissance de Lucas' },
  { id: 'e5', personId: 'p11', type: 'BIRTH', date: '2010-06-18', place: 'Lyon, France', description: 'Naissance de Léa' },
  { id: 'e6', personId: 'p16', type: 'BIRTH', date: '2033-04-08', place: 'Lyon, France', description: 'Naissance de Noah' },
];

/** Graphe de démonstration complet. */
export const demoGraph = {
  persons: demoPersons,
  relations: demoRelations,
  events: demoEvents,
};
