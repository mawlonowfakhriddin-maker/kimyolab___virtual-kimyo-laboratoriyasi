import {
  findReactionOutcome,
  REAGENTS,
  type ReactionOutcome,
  type ReactionProduct,
  type Reagent,
  type SafetyTier,
} from './chemistryData';

export const TOTAL_CATALOG_ELEMENTS = 1_000_000;

interface PeriodicElementDef {
  z: number;
  symbol: string;
  name: string;
  state: Reagent['state'];
  category: string;
  color: string;
  safetyTier: SafetyTier;
  ph: number;
}

export const PERIODIC_ELEMENTS_118: PeriodicElementDef[] = [
  { z: 1, symbol: 'H', name: 'Vodorod', state: 'Gaz', category: 'Nometall', color: '#E0F2FE', safetyTier: 'caution', ph: 7.0 },
  { z: 2, symbol: 'He', name: 'Geliy', state: 'Gaz', category: 'Inert gaz', color: '#FEF9C3', safetyTier: 'safe', ph: 7.0 },
  { z: 3, symbol: 'Li', name: 'Litiy', state: 'Metall', category: 'Ishqoriy metall', color: '#CBD5E1', safetyTier: 'hazard', ph: 12.5 },
  { z: 4, symbol: 'Be', name: 'Berilliy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#94A3B8', safetyTier: 'caution', ph: 7.5 },
  { z: 5, symbol: 'B', name: 'Bor', state: 'Qattiq', category: 'Metalloid', color: '#78716C', safetyTier: 'safe', ph: 6.5 },
  { z: 6, symbol: 'C', name: 'Uglerod', state: 'Qattiq', category: 'Nometall', color: '#334155', safetyTier: 'safe', ph: 7.0 },
  { z: 7, symbol: 'N', name: 'Azot', state: 'Gaz', category: 'Nometall', color: '#DBEAFE', safetyTier: 'safe', ph: 7.0 },
  { z: 8, symbol: 'O', name: 'Kislorod', state: 'Gaz', category: 'Nometall', color: '#BAE6FD', safetyTier: 'safe', ph: 7.0 },
  { z: 9, symbol: 'F', name: 'Ftor', state: 'Gaz', category: 'Galogen', color: '#FEF08A', safetyTier: 'hazard', ph: 2.0 },
  { z: 10, symbol: 'Ne', name: 'Neon', state: 'Gaz', category: 'Inert gaz', color: '#FED7AA', safetyTier: 'safe', ph: 7.0 },
  { z: 11, symbol: 'Na', name: 'Natriy', state: 'Metall', category: 'Ishqoriy metall', color: '#E2E8F0', safetyTier: 'hazard', ph: 13.5 },
  { z: 12, symbol: 'Mg', name: 'Magniy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#CBD5E1', safetyTier: 'caution', ph: 8.5 },
  { z: 13, symbol: 'Al', name: 'Alyuminiy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 14, symbol: 'Si', name: 'Kremniy', state: 'Qattiq', category: 'Metalloid', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 15, symbol: 'P', name: 'Fosfor', state: 'Qattiq', category: 'Nometall', color: '#DC2626', safetyTier: 'caution', ph: 5.5 },
  { z: 16, symbol: 'S', name: 'Oltingugurt', state: 'Qattiq', category: 'Nometall', color: '#FACC15', safetyTier: 'safe', ph: 6.5 },
  { z: 17, symbol: 'Cl', name: 'Xlor', state: 'Gaz', category: 'Galogen', color: '#BEF264', safetyTier: 'hazard', ph: 2.2 },
  { z: 18, symbol: 'Ar', name: 'Argon', state: 'Gaz', category: 'Inert gaz', color: '#E9D5FF', safetyTier: 'safe', ph: 7.0 },
  { z: 19, symbol: 'K', name: 'Kaliy', state: 'Metall', category: 'Ishqoriy metall', color: '#CBD5E1', safetyTier: 'hazard', ph: 13.8 },
  { z: 20, symbol: 'Ca', name: 'Kalsiy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#94A3B8', safetyTier: 'caution', ph: 11.5 },
  { z: 21, symbol: 'Sc', name: 'Skandiy', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 22, symbol: 'Ti', name: 'Titan', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 23, symbol: 'V', name: 'Vanadiy', state: 'Metall', category: 'O‘tish metalli', color: '#475569', safetyTier: 'caution', ph: 6.8 },
  { z: 24, symbol: 'Cr', name: 'Xrom', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'caution', ph: 7.0 },
  { z: 25, symbol: 'Mn', name: 'Marganes', state: 'Metall', category: 'O‘tish metalli', color: '#78716C', safetyTier: 'safe', ph: 7.0 },
  { z: 26, symbol: 'Fe', name: 'Temir', state: 'Metall', category: 'O‘tish metalli', color: '#475569', safetyTier: 'safe', ph: 7.0 },
  { z: 27, symbol: 'Co', name: 'Kobalt', state: 'Metall', category: 'O‘tish metalli', color: '#2563EB', safetyTier: 'caution', ph: 7.0 },
  { z: 28, symbol: 'Ni', name: 'Nikel', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 29, symbol: 'Cu', name: 'Mis', state: 'Metall', category: 'O‘tish metalli', color: '#D97706', safetyTier: 'safe', ph: 7.0 },
  { z: 30, symbol: 'Zn', name: 'Rux', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 31, symbol: 'Ga', name: 'Galliy', state: 'Metall', category: 'Metall', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 32, symbol: 'Ge', name: 'Germaniy', state: 'Qattiq', category: 'Metalloid', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 33, symbol: 'As', name: 'Mishyak', state: 'Qattiq', category: 'Metalloid', color: '#475569', safetyTier: 'hazard', ph: 6.0 },
  { z: 34, symbol: 'Se', name: 'Selen', state: 'Qattiq', category: 'Nometall', color: '#78716C', safetyTier: 'caution', ph: 6.5 },
  { z: 35, symbol: 'Br', name: 'Brom', state: 'Suyuqlik', category: 'Galogen', color: '#991B1B', safetyTier: 'hazard', ph: 3.5 },
  { z: 36, symbol: 'Kr', name: 'Kripton', state: 'Gaz', category: 'Inert gaz', color: '#E0E7FF', safetyTier: 'safe', ph: 7.0 },
  { z: 37, symbol: 'Rb', name: 'Rubidiy', state: 'Metall', category: 'Ishqoriy metall', color: '#CBD5E1', safetyTier: 'hazard', ph: 13.8 },
  { z: 38, symbol: 'Sr', name: 'Stronsiy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#94A3B8', safetyTier: 'caution', ph: 11.5 },
  { z: 39, symbol: 'Y', name: 'Ittriy', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 40, symbol: 'Zr', name: 'Sirkoniy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 41, symbol: 'Nb', name: 'Niobiy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 42, symbol: 'Mo', name: 'Molibden', state: 'Metall', category: 'O‘tish metalli', color: '#475569', safetyTier: 'safe', ph: 7.0 },
  { z: 43, symbol: 'Tc', name: 'Texnetsiy', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 44, symbol: 'Ru', name: 'Ruteniy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 45, symbol: 'Rh', name: 'Rodiy', state: 'Metall', category: 'O‘tish metalli', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 46, symbol: 'Pd', name: 'Palladiy', state: 'Metall', category: 'O‘tish metalli', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 47, symbol: 'Ag', name: 'Kumush', state: 'Metall', category: 'O‘tish metalli', color: '#E2E8F0', safetyTier: 'safe', ph: 7.0 },
  { z: 48, symbol: 'Cd', name: 'Kadmiy', state: 'Metall', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 49, symbol: 'In', name: 'Indiy', state: 'Metall', category: 'Metall', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 50, symbol: 'Sn', name: 'Qalay', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 51, symbol: 'Sb', name: 'Surma', state: 'Qattiq', category: 'Metalloid', color: '#64748B', safetyTier: 'caution', ph: 7.0 },
  { z: 52, symbol: 'Te', name: 'Tellur', state: 'Qattiq', category: 'Metalloid', color: '#64748B', safetyTier: 'caution', ph: 7.0 },
  { z: 53, symbol: 'I', name: 'Yod', state: 'Qattiq', category: 'Galogen', color: '#7C2D12', safetyTier: 'caution', ph: 6.2 },
  { z: 54, symbol: 'Xe', name: 'Ksenon', state: 'Gaz', category: 'Inert gaz', color: '#DBEAFE', safetyTier: 'safe', ph: 7.0 },
  { z: 55, symbol: 'Cs', name: 'Seziy', state: 'Metall', category: 'Ishqoriy metall', color: '#FDE68A', safetyTier: 'hazard', ph: 14.0 },
  { z: 56, symbol: 'Ba', name: 'Bariy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#94A3B8', safetyTier: 'hazard', ph: 11.8 },
  { z: 57, symbol: 'La', name: 'Lantan', state: 'Metall', category: 'Lantanoid', color: '#CBD5E1', safetyTier: 'safe', ph: 7.5 },
  { z: 58, symbol: 'Ce', name: 'Seriy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'caution', ph: 7.2 },
  { z: 59, symbol: 'Pr', name: 'Prazeodim', state: 'Metall', category: 'Lantanoid', color: '#A7F3D0', safetyTier: 'safe', ph: 7.0 },
  { z: 60, symbol: 'Nd', name: 'Neodim', state: 'Metall', category: 'Lantanoid', color: '#C4B5FD', safetyTier: 'safe', ph: 7.0 },
  { z: 61, symbol: 'Pm', name: 'Prometiy', state: 'Metall', category: 'Lantanoid', color: '#86EFAC', safetyTier: 'hazard', ph: 7.0 },
  { z: 62, symbol: 'Sm', name: 'Samariy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 63, symbol: 'Eu', name: 'Yevropiy', state: 'Metall', category: 'Lantanoid', color: '#CBD5E1', safetyTier: 'caution', ph: 8.0 },
  { z: 64, symbol: 'Gd', name: 'Gadoliniy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 65, symbol: 'Tb', name: 'Terbiy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 66, symbol: 'Dy', name: 'Disproziy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 67, symbol: 'Ho', name: 'Golmiy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 68, symbol: 'Er', name: 'Erbiy', state: 'Metall', category: 'Lantanoid', color: '#FBCFE8', safetyTier: 'safe', ph: 7.0 },
  { z: 69, symbol: 'Tm', name: 'Tuliy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 70, symbol: 'Yb', name: 'Itterbiy', state: 'Metall', category: 'Lantanoid', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 71, symbol: 'Lu', name: 'Lyutetsiy', state: 'Metall', category: 'Lantanoid', color: '#94A3B8', safetyTier: 'safe', ph: 7.0 },
  { z: 72, symbol: 'Hf', name: 'Gafniy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 73, symbol: 'Ta', name: 'Tantal', state: 'Metall', category: 'O‘tish metalli', color: '#475569', safetyTier: 'safe', ph: 7.0 },
  { z: 74, symbol: 'W', name: 'Volfram', state: 'Metall', category: 'O‘tish metalli', color: '#334155', safetyTier: 'safe', ph: 7.0 },
  { z: 75, symbol: 'Re', name: 'Reniy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'safe', ph: 7.0 },
  { z: 76, symbol: 'Os', name: 'Osmiy', state: 'Metall', category: 'O‘tish metalli', color: '#1E3A8A', safetyTier: 'caution', ph: 7.0 },
  { z: 77, symbol: 'Ir', name: 'Iridiy', state: 'Metall', category: 'O‘tish metalli', color: '#CBD5E1', safetyTier: 'safe', ph: 7.0 },
  { z: 78, symbol: 'Pt', name: 'Platina', state: 'Metall', category: 'O‘tish metalli', color: '#E2E8F0', safetyTier: 'safe', ph: 7.0 },
  { z: 79, symbol: 'Au', name: 'Oltin', state: 'Metall', category: 'O‘tish metalli', color: '#FACC15', safetyTier: 'safe', ph: 7.0 },
  { z: 80, symbol: 'Hg', name: 'Simob', state: 'Suyuqlik', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 81, symbol: 'Tl', name: 'Talliy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 82, symbol: 'Pb', name: 'Qo‘rg‘oshin', state: 'Metall', category: 'Metall', color: '#475569', safetyTier: 'hazard', ph: 7.0 },
  { z: 83, symbol: 'Bi', name: 'Vismut', state: 'Metall', category: 'Metall', color: '#C084FC', safetyTier: 'safe', ph: 7.0 },
  { z: 84, symbol: 'Po', name: 'Poloniy', state: 'Metall', category: 'Metalloid', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 85, symbol: 'At', name: 'Astat', state: 'Qattiq', category: 'Galogen', color: '#334155', safetyTier: 'hazard', ph: 6.5 },
  { z: 86, symbol: 'Rn', name: 'Radon', state: 'Gaz', category: 'Inert gaz', color: '#E2E8F0', safetyTier: 'hazard', ph: 7.0 },
  { z: 87, symbol: 'Fr', name: 'Fransiy', state: 'Metall', category: 'Ishqoriy metall', color: '#CBD5E1', safetyTier: 'hazard', ph: 14.0 },
  { z: 88, symbol: 'Ra', name: 'Radiy', state: 'Metall', category: 'Ishqoriy-yer metall', color: '#86EFAC', safetyTier: 'hazard', ph: 12.0 },
  { z: 89, symbol: 'Ac', name: 'Aktiniy', state: 'Metall', category: 'Aktinoid', color: '#93C5FD', safetyTier: 'hazard', ph: 7.0 },
  { z: 90, symbol: 'Th', name: 'Toriy', state: 'Metall', category: 'Aktinoid', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 91, symbol: 'Pa', name: 'Protaktiniy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 92, symbol: 'U', name: 'Uran', state: 'Metall', category: 'Aktinoid', color: '#4D7C0F', safetyTier: 'hazard', ph: 7.0 },
  { z: 93, symbol: 'Np', name: 'Neptuniy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 94, symbol: 'Pu', name: 'Plutoniy', state: 'Metall', category: 'Aktinoid', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 95, symbol: 'Am', name: 'Ameritsiy', state: 'Metall', category: 'Aktinoid', color: '#CBD5E1', safetyTier: 'hazard', ph: 7.0 },
  { z: 96, symbol: 'Cm', name: 'Kyuriy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 97, symbol: 'Bk', name: 'Berkliy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 98, symbol: 'Cf', name: 'Kaliforniy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 99, symbol: 'Es', name: 'Eynshteyniy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 100, symbol: 'Fm', name: 'Fermiy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 101, symbol: 'Md', name: 'Mendeleviy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 102, symbol: 'No', name: 'Nobeliy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 103, symbol: 'Lr', name: 'Lourensiy', state: 'Metall', category: 'Aktinoid', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 104, symbol: 'Rf', name: 'Rezerfordiy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 105, symbol: 'Db', name: 'Dubniy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 106, symbol: 'Sg', name: 'Siborgiy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 107, symbol: 'Bh', name: 'Boriy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 108, symbol: 'Hs', name: 'Xassiy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 109, symbol: 'Mt', name: 'Meytneriy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 110, symbol: 'Ds', name: 'Darmshtadtiy', state: 'Metall', category: 'O‘tish metalli', color: '#64748B', safetyTier: 'hazard', ph: 7.0 },
  { z: 111, symbol: 'Rg', name: 'Rentgeniy', state: 'Metall', category: 'O‘tish metalli', color: '#FDE047', safetyTier: 'hazard', ph: 7.0 },
  { z: 112, symbol: 'Cn', name: 'Kopernitsiy', state: 'Suyuqlik', category: 'O‘tish metalli', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 113, symbol: 'Nh', name: 'Nixoniy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 114, symbol: 'Fl', name: 'Fleroviy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 115, symbol: 'Mc', name: 'Moskoviy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 116, symbol: 'Lv', name: 'Livermoriy', state: 'Metall', category: 'Metall', color: '#94A3B8', safetyTier: 'hazard', ph: 7.0 },
  { z: 117, symbol: 'Ts', name: 'Tennessin', state: 'Qattiq', category: 'Galogen', color: '#475569', safetyTier: 'hazard', ph: 6.5 },
  { z: 118, symbol: 'Og', name: 'Oganesson', state: 'Gaz', category: 'Inert gaz', color: '#DDD6FE', safetyTier: 'hazard', ph: 7.0 },
];

const IUPAC_ROOTS: Record<string, { name: string; sym: string }> = {
  '0': { name: 'nil', sym: 'n' },
  '1': { name: 'un', sym: 'u' },
  '2': { name: 'bi', sym: 'b' },
  '3': { name: 'tri', sym: 't' },
  '4': { name: 'kvad', sym: 'q' },
  '5': { name: 'pent', sym: 'p' },
  '6': { name: 'geks', sym: 'h' },
  '7': { name: 'sept', sym: 's' },
  '8': { name: 'okt', sym: 'o' },
  '9': { name: 'enn', sym: 'e' },
};

// 90 cations × 100 anions × 111 structural/hydrate/isotope variants = 999,000 unique compounds (#1,001 .. #1,000,000)
const CATALOG_CATIONS = PERIODIC_ELEMENTS_118.filter(
  (el) => !['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og'].includes(el.symbol),
).slice(0, 90);

const CATALOG_ANIONS: Array<{
  formula: string;
  name: string;
  state: Reagent['state'];
  ph: number;
  color: string;
}> = [
  { formula: 'O', name: 'oksidi', state: 'Qattiq', ph: 8.5, color: '#CBD5E1' },
  { formula: 'O₂', name: 'peroksidi', state: 'Qattiq', ph: 9.2, color: '#FEF9C3' },
  { formula: 'S', name: 'sulfidi', state: 'Qattiq', ph: 7.4, color: '#78716C' },
  { formula: 'S₂', name: 'disulfidi', state: 'Qattiq', ph: 7.0, color: '#FACC15' },
  { formula: 'Cl', name: 'xloridi', state: 'Qattiq', ph: 6.8, color: '#E2E8F0' },
  { formula: 'Cl₂', name: 'dixloridi', state: 'Eritma', ph: 6.2, color: '#E0F2FE' },
  { formula: 'Cl₃', name: 'trixloridi', state: 'Eritma', ph: 4.8, color: '#FEF3C7' },
  { formula: 'Br', name: 'bromidi', state: 'Qattiq', ph: 6.9, color: '#FED7AA' },
  { formula: 'Br₂', name: 'dibromidi', state: 'Eritma', ph: 6.3, color: '#FDBA74' },
  { formula: 'I', name: 'yodidi', state: 'Qattiq', ph: 7.0, color: '#FDE047' },
  { formula: 'I₂', name: 'diyodidi', state: 'Qattiq', ph: 6.6, color: '#B45309' },
  { formula: 'F', name: 'ftoridi', state: 'Qattiq', ph: 7.2, color: '#F8FAFC' },
  { formula: 'F₂', name: 'diftoridi', state: 'Qattiq', ph: 6.5, color: '#E0F2FE' },
  { formula: 'F₄', name: 'tetraftoridi', state: 'Gaz', ph: 5.5, color: '#BAE6FD' },
  { formula: 'F₆', name: 'geksaftoridi', state: 'Gaz', ph: 4.5, color: '#FEF08A' },
  { formula: 'N', name: 'nitridi', state: 'Qattiq', ph: 8.0, color: '#475569' },
  { formula: 'P', name: 'fosfidi', state: 'Qattiq', ph: 7.5, color: '#64748B' },
  { formula: 'C', name: 'karbidi', state: 'Qattiq', ph: 7.0, color: '#334155' },
  { formula: 'Si', name: 'silitsidi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'B', name: 'boridi', state: 'Qattiq', ph: 7.0, color: '#475569' },
  { formula: 'H', name: 'gidridi', state: 'Qattiq', ph: 10.5, color: '#F1F5F9' },
  { formula: 'H₂', name: 'digidridi', state: 'Qattiq', ph: 9.8, color: '#E2E8F0' },
  { formula: 'OH', name: 'gidroksidi', state: 'Qattiq', ph: 12.2, color: '#F8FAFC' },
  { formula: '(OH)₂', name: 'digidroksidi', state: 'Qattiq', ph: 11.4, color: '#DBEAFE' },
  { formula: '(OH)₃', name: 'trigidroksidi', state: 'Qattiq', ph: 9.5, color: '#FED7AA' },
  { formula: 'NO₃', name: 'nitrati', state: 'Eritma', ph: 6.7, color: '#E0F2FE' },
  { formula: '(NO₃)₂', name: 'dinitrati', state: 'Eritma', ph: 5.8, color: '#BAE6FD' },
  { formula: 'NO₂', name: 'nitriti', state: 'Qattiq', ph: 7.6, color: '#FEF9C3' },
  { formula: 'SO₄', name: 'sulfati', state: 'Eritma', ph: 6.4, color: '#DBEAFE' },
  { formula: '(SO₄)₂', name: 'disulfati', state: 'Eritma', ph: 4.5, color: '#93C5FD' },
  { formula: 'SO₃', name: 'sulfiti', state: 'Qattiq', ph: 7.8, color: '#F1F5F9' },
  { formula: 'S₂O₃', name: 'tiosulfati', state: 'Eritma', ph: 7.2, color: '#E2E8F0' },
  { formula: 'CO₃', name: 'karbonati', state: 'Qattiq', ph: 9.4, color: '#F8FAFC' },
  { formula: 'HCO₃', name: 'gidrokarbonati', state: 'Qattiq', ph: 8.3, color: '#F1F5F9' },
  { formula: 'PO₄', name: 'fosfati', state: 'Qattiq', ph: 8.8, color: '#F8FAFC' },
  { formula: 'HPO₄', name: 'gidrofosfati', state: 'Qattiq', ph: 8.1, color: '#F1F5F9' },
  { formula: 'H₂PO₄', name: 'digidrofosfati', state: 'Eritma', ph: 4.9, color: '#E0F2FE' },
  { formula: 'SiO₃', name: 'silikati', state: 'Qattiq', ph: 10.2, color: '#E2E8F0' },
  { formula: 'MnO₄', name: 'permanganati', state: 'Eritma', ph: 7.0, color: '#9333EA' },
  { formula: 'CrO₄', name: 'xromati', state: 'Eritma', ph: 7.5, color: '#FACC15' },
  { formula: 'Cr₂O₇', name: 'bixromati', state: 'Eritma', ph: 4.2, color: '#EA580C' },
  { formula: 'CN', name: 'sianidi', state: 'Qattiq', ph: 9.0, color: '#F1F5F9' },
  { formula: 'SCN', name: 'rodanidi', state: 'Eritma', ph: 6.8, color: '#FCA5A5' },
  { formula: 'CH₃COO', name: 'atsetati', state: 'Eritma', ph: 7.4, color: '#FEF3C7' },
  { formula: 'C₂O₄', name: 'oksalati', state: 'Qattiq', ph: 6.5, color: '#F8FAFC' },
  { formula: 'AlO₂', name: 'alyuminati', state: 'Qattiq', ph: 11.2, color: '#E2E8F0' },
  { formula: 'ClO₃', name: 'xlorati', state: 'Qattiq', ph: 7.0, color: '#F1F5F9' },
  { formula: 'ClO₄', name: 'perxlorati', state: 'Qattiq', ph: 6.9, color: '#E2E8F0' },
  { formula: 'BrO₃', name: 'bromati', state: 'Qattiq', ph: 7.0, color: '#FEF3C7' },
  { formula: 'IO₃', name: 'yodati', state: 'Qattiq', ph: 7.0, color: '#FED7AA' },
  { formula: 'HS', name: 'gidrosulfidi', state: 'Eritma', ph: 9.5, color: '#FEF9C3' },
  { formula: 'N₃', name: 'azidi', state: 'Qattiq', ph: 7.4, color: '#F1F5F9' },
  { formula: 'AsO₄', name: 'arsenati', state: 'Qattiq', ph: 8.5, color: '#E2E8F0' },
  { formula: 'VO₃', name: 'vanadati', state: 'Qattiq', ph: 7.5, color: '#FDE047' },
  { formula: 'WO₄', name: 'volframati', state: 'Qattiq', ph: 7.6, color: '#F8FAFC' },
  { formula: 'MoO₄', name: 'molibdati', state: 'Qattiq', ph: 7.5, color: '#E0F2FE' },
  { formula: 'Se', name: 'selenidi', state: 'Qattiq', ph: 7.0, color: '#64748B' },
  { formula: 'Te', name: 'telluridi', state: 'Qattiq', ph: 7.0, color: '#475569' },
  { formula: 'As', name: 'arsenidi', state: 'Qattiq', ph: 7.0, color: '#475569' },
  { formula: 'Sb', name: 'antimonidi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'Bi', name: 'vismutidi', state: 'Metall', ph: 7.0, color: '#A855F7' },
  { formula: 'Ge', name: 'germanidi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'Sn', name: 'stannidi', state: 'Metall', ph: 7.0, color: '#94A3B8' },
  { formula: 'Pb', name: 'plyumbidi', state: 'Metall', ph: 7.0, color: '#475569' },
  { formula: 'Ti', name: 'titan qotishmasi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'Zr', name: 'sirkoniy qotishmasi', state: 'Metall', ph: 7.0, color: '#94A3B8' },
  { formula: 'Hf', name: 'gafniy qotishmasi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'V', name: 'vanadiy qotishmasi', state: 'Metall', ph: 7.0, color: '#475569' },
  { formula: 'Nb', name: 'niobiy qotishmasi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'Ta', name: 'tantal qotishmasi', state: 'Metall', ph: 7.0, color: '#475569' },
  { formula: 'Cr', name: 'xrom qotishmasi', state: 'Metall', ph: 7.0, color: '#94A3B8' },
  { formula: 'Mo', name: 'molibden qotishmasi', state: 'Metall', ph: 7.0, color: '#64748B' },
  { formula: 'W', name: 'volfram qotishmasi', state: 'Metall', ph: 7.0, color: '#334155' },
  { formula: 'Mn', name: 'marganes qotishmasi', state: 'Metall', ph: 7.0, color: '#78716C' },
  { formula: 'Fe', name: 'ferroqotishmasi', state: 'Metall', ph: 7.0, color: '#475569' },
  { formula: 'Co', name: 'kobalt qotishmasi', state: 'Metall', ph: 7.0, color: '#2563EB' },
  { formula: 'Ni', name: 'nikel qotishmasi', state: 'Metall', ph: 7.0, color: '#94A3B8' },
  { formula: 'Pd', name: 'palladiy qotishmasi', state: 'Metall', ph: 7.0, color: '#CBD5E1' },
  { formula: 'Pt', name: 'platina qotishmasi', state: 'Metall', ph: 7.0, color: '#E2E8F0' },
  { formula: 'Cu', name: 'mis qotishmasi', state: 'Metall', ph: 7.0, color: '#D97706' },
  { formula: 'Ag', name: 'kumush qotishmasi', state: 'Metall', ph: 7.0, color: '#E2E8F0' },
  { formula: 'Au', name: 'oltin qotishmasi', state: 'Metall', ph: 7.0, color: '#FACC15' },
  { formula: 'Zn', name: 'rux qotishmasi', state: 'Metall', ph: 7.0, color: '#94A3B8' },
  { formula: 'Al', name: 'alyuminiy qotishmasi', state: 'Metall', ph: 7.0, color: '#CBD5E1' },
  { formula: 'BO₃', name: 'borati', state: 'Qattiq', ph: 9.1, color: '#F8FAFC' },
  { formula: 'FeO₄', name: 'ferrati', state: 'Eritma', ph: 9.8, color: '#A855F7' },
  { formula: 'OCN', name: 'sianati', state: 'Qattiq', ph: 8.2, color: '#F1F5F9' },
  { formula: 'HCOO', name: 'formiati', state: 'Eritma', ph: 7.3, color: '#FEF9C3' },
  { formula: 'C₆H₅COO', name: 'benzoati', state: 'Qattiq', ph: 7.6, color: '#F8FAFC' },
  { formula: 'BF₄', name: 'tetraflorborati', state: 'Eritma', ph: 5.2, color: '#E0F2FE' },
  { formula: 'PF₆', name: 'geksaflorfosfati', state: 'Eritma', ph: 5.5, color: '#BAE6FD' },
  { formula: 'SiF₆', name: 'geksaflorsilikati', state: 'Eritma', ph: 4.8, color: '#DBEAFE' },
  { formula: 'TiO₃', name: 'titanati', state: 'Qattiq', ph: 7.4, color: '#F8FAFC' },
  { formula: 'ZrO₃', name: 'sirkonati', state: 'Qattiq', ph: 7.4, color: '#F1F5F9' },
  { formula: 'SnO₃', name: 'stannati', state: 'Qattiq', ph: 9.0, color: '#E2E8F0' },
  { formula: 'PbO₂', name: 'plyumbati', state: 'Qattiq', ph: 8.5, color: '#78716C' },
  { formula: 'SeO₄', name: 'selenati', state: 'Eritma', ph: 6.4, color: '#E0F2FE' },
  { formula: 'TeO₄', name: 'tellurati', state: 'Qattiq', ph: 6.8, color: '#F1F5F9' },
  { formula: 'ReO₄', name: 'perrenati', state: 'Eritma', ph: 6.5, color: '#BAE6FD' },
  { formula: 'OsO₄', name: 'osmati', state: 'Qattiq', ph: 7.1, color: '#FEF08A' },
];

const STRUCTURAL_VARIANTS: string[] = [
  '',
  '·H₂O',
  '·2H₂O',
  '·3H₂O',
  '·4H₂O',
  '·5H₂O',
  '·6H₂O',
  '·7H₂O',
  '·10H₂O',
  '(aq)',
  '(alfa)',
  '(beta)',
  '(gamma)',
  '(delta)',
  '(nano)',
  '(kristall)',
  ...Array.from({ length: 95 }, (_, idx) => `(izotop-${idx + 1})`),
];

function buildIupacElement(z: number): Reagent {
  const digits = String(z).split('');
  let rawName = '';
  let rawSym = '';
  for (const d of digits) {
    const root = IUPAC_ROOTS[d];
    rawName += root.name;
    rawSym += root.sym;
  }
  const uzName = `${rawName.charAt(0).toUpperCase()}${rawName.slice(1)}iy`;
  const symbol = `${rawSym.charAt(0).toUpperCase()}${rawSym.slice(1)}`;
  const colors = ['#94A3B8', '#CBD5E1', '#A5B4FC', '#FDE68A', '#C4B5FD'];

  return {
    id: `cat_${z}`,
    name: `#${z} · ${uzName}`,
    formula: symbol,
    state: z % 18 === 0 ? 'Gaz' : 'Metall',
    minGrade: 5,
    safetyTier: 'caution',
    liquidColor: colors[z % colors.length],
    ph: 7.0,
    description: `${z}-tartib raqamli IUPAC tizimli o‘ta og‘ir element (${uzName}).`,
  };
}

export function getCatalogElement(index: number): Reagent {
  const clamped = Math.min(TOTAL_CATALOG_ELEMENTS, Math.max(1, Math.floor(index)));

  if (clamped <= 118) {
    const el = PERIODIC_ELEMENTS_118[clamped - 1];
    const customDescription =
      el.z === 7
        ? 'Rangsiz, hidsiz gaz (N₂). Erish: −210 °C, qaynash: −195.8 °C; N≡N uch bog‘i (945 kJ/mol) sababli 22 °C da barqaror (inert), lekin Li bilan reaksiyaga kirishadi.'
        : `Mendeleyev davriy jadvali ${el.z}-elementi (${el.category}).`;
    return {
      id: `cat_${el.z}`,
      name: `#${el.z} · ${el.name}`,
      formula: el.symbol,
      state: el.state,
      minGrade: 5,
      safetyTier: el.safetyTier,
      liquidColor: el.color,
      ph: el.ph,
      description: customDescription,
    };
  }

  if (clamped <= 1000) {
    return buildIupacElement(clamped);
  }

  // 1,001 .. 1,000,000 => 999,000 deterministic compounds
  const offset = clamped - 1001;
  const variantCount = STRUCTURAL_VARIANTS.length; // 111
  const anionCount = CATALOG_ANIONS.length; // 100

  const variantIdx = offset % variantCount;
  const anionIdx = Math.floor(offset / variantCount) % anionCount;
  const cationIdx = Math.floor(offset / (variantCount * anionCount)) % CATALOG_CATIONS.length;

  const cation = CATALOG_CATIONS[cationIdx];
  const anion = CATALOG_ANIONS[anionIdx];
  const variant = STRUCTURAL_VARIANTS[variantIdx];

  const formula = `${cation.symbol}${anion.formula}${variant}`;
  const variantLabel = variant ? ` ${variant}` : '';

  return {
    id: `cat_${clamped}`,
    name: `#${clamped.toLocaleString('en-US').replace(/,/g, ' ')} · ${cation.name} ${anion.name}${variantLabel}`,
    formula,
    state: variant === '(aq)' ? 'Eritma' : anion.state,
    minGrade: 5,
    safetyTier: cation.safetyTier === 'hazard' ? 'caution' : 'safe',
    liquidColor: anion.color === '#F8FAFC' || anion.color === '#F1F5F9' ? cation.color : anion.color,
    ph: anion.ph,
    description: `1 000 000 element bazasi #${clamped}: ${cation.name} (${cation.symbol}) asosidagi birikma.`,
  };
}

export function getCatalogPage(page: number, pageSize: number): Reagent[] {
  const startIndex = Math.max(1, (page - 1) * pageSize + 1);
  const endIndex = Math.min(TOTAL_CATALOG_ELEMENTS, startIndex + pageSize - 1);
  const items: Reagent[] = [];
  for (let i = startIndex; i <= endIndex; i++) {
    items.push(getCatalogElement(i));
  }
  return items;
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’‘`ʻ]/g, '')
    .trim();
}

export function getCatalogIndexFromId(id: string): number | null {
  if (!id.startsWith('cat_')) return null;
  const num = Number(id.slice(4));
  if (Number.isInteger(num) && num >= 1 && num <= TOTAL_CATALOG_ELEMENTS) {
    return num;
  }
  return null;
}

export function searchCatalogElements(rawQuery: string, maxResults = 24): Reagent[] {
  const q = rawQuery.trim();
  if (!q) return getCatalogPage(1, maxResults);

  // Direct numeric jump (#79, 79, 500000, 1000000)
  const numericMatch = q.replace(/^#/, '').replace(/\s+/g, '');
  if (/^\d+$/.test(numericMatch)) {
    const num = Number(numericMatch);
    if (num >= 1 && num <= TOTAL_CATALOG_ELEMENTS) {
      const results: Reagent[] = [];
      const start = Math.max(1, num);
      const end = Math.min(TOTAL_CATALOG_ELEMENTS, start + maxResults - 1);
      for (let i = start; i <= end; i++) {
        results.push(getCatalogElement(i));
      }
      return results;
    }
  }

  const lower = normalizeSearchText(q);
  const results: Reagent[] = [];

  // 1. Search all 118 real periodic elements
  for (const el of PERIODIC_ELEMENTS_118) {
    if (
      normalizeSearchText(el.name).includes(lower) ||
      normalizeSearchText(el.symbol).includes(lower) ||
      normalizeSearchText(el.category).includes(lower)
    ) {
      results.push(getCatalogElement(el.z));
      if (results.length >= maxResults) return results;
    }
  }

  // 2. Search IUPAC 119..1000 if query matches systematic prefix
  for (let z = 119; z <= 1000 && results.length < maxResults; z++) {
    const item = getCatalogElement(z);
    if (
      normalizeSearchText(item.name).includes(lower) ||
      normalizeSearchText(item.formula).includes(lower)
    ) {
      results.push(item);
    }
  }
  if (results.length >= maxResults) return results;

  // 3. Search deterministic compounds in O(cations + anions) without iterating 1,000,000
  const variantCount = STRUCTURAL_VARIANTS.length;
  const anionCount = CATALOG_ANIONS.length;

  for (let cIdx = 0; cIdx < CATALOG_CATIONS.length && results.length < maxResults; cIdx++) {
    const c = CATALOG_CATIONS[cIdx];
    const cMatches =
      normalizeSearchText(c.name).includes(lower) ||
      normalizeSearchText(c.symbol).includes(lower);

    for (let aIdx = 0; aIdx < anionCount && results.length < maxResults; aIdx++) {
      const a = CATALOG_ANIONS[aIdx];
      const aMatches =
        normalizeSearchText(a.name).includes(lower) ||
        normalizeSearchText(a.formula).includes(lower);
      if (
        cMatches ||
        aMatches ||
        normalizeSearchText(`${c.symbol}${a.formula}`).includes(lower)
      ) {
        const index = 1001 + cIdx * anionCount * variantCount + aIdx * variantCount;
        results.push(getCatalogElement(index));
      }
    }
  }

  return results;
}

export function findAnyReagentById(id: string): Reagent | undefined {
  const curated = REAGENTS.find((r) => r.id === id);
  if (curated) return curated;

  if (id.startsWith('cat_')) {
    const num = Number(id.slice(4));
    if (Number.isInteger(num) && num >= 1 && num <= TOTAL_CATALOG_ELEMENTS) {
      return getCatalogElement(num);
    }
  }
  return undefined;
}

const PERIODIC_TO_CURATED_ID: Record<string, string> = {
  cat_11: 'sodium',
  cat_26: 'iron',
  cat_30: 'zinc',
  cat_53: 'iodine',
};

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

function toSubscript(n: number): string {
  if (n <= 1) return '';
  return String(n)
    .split('')
    .map((d) => SUBSCRIPT_DIGITS[Number(d)] ?? d)
    .join('');
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

const NOBLE_GASES = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og']);
const NONMETAL_SYMBOLS = new Set(['H', 'B', 'C', 'N', 'O', 'F', 'Si', 'P', 'S', 'Cl', 'As', 'Se', 'Br', 'Te', 'I', 'At']);
const DIATOMIC_ELEMENT_SYMBOLS = new Set(['H', 'N', 'O', 'F', 'Cl', 'Br', 'I']);

const ELEMENT_VALENCE_MAP: Record<string, number> = {
  H: 1, Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Fr: 1, Ag: 1,
  Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Ra: 2, Zn: 2, Cd: 2, Hg: 2, Cu: 2, Ni: 2, Co: 2, Mn: 2, Pb: 2, Sn: 2, Pt: 2,
  B: 3, Al: 3, Ga: 3, In: 3, Fe: 3, Cr: 3, Au: 3, Bi: 3, Sb: 3, Sc: 3, Y: 3, La: 3,
  C: 4, Si: 4, Ge: 4, Ti: 4, Zr: 4, Hf: 4, V: 5, Nb: 5, Ta: 5, P: 3, N: 3,
  O: 2, S: 2, Se: 2, Te: 2,
  F: 1, Cl: 1, Br: 1, I: 1, At: 1,
};

const ACTIVE_ACID_REACTING_METALS = new Set([
  'Li', 'Na', 'K', 'Rb', 'Cs', 'Fr',
  'Ca', 'Sr', 'Ba', 'Ra', 'Mg', 'Be',
  'Al', 'Mn', 'Zn', 'Cr', 'Fe', 'Cd', 'Co', 'Ni', 'Sn', 'Pb',
]);

const ALKALI_METALS = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
const ALKALINE_EARTH_METALS = new Set(['Ca', 'Sr', 'Ba', 'Ra']);

const NONMETAL_ANION_META: Record<
  string,
  { anionName: string; valence: number; color: string; stateLabel: string; ph: number }
> = {
  O: { anionName: 'oksidi', valence: 2, color: '#E2E8F0', stateLabel: 'Qattiq oksid', ph: 8.5 },
  S: { anionName: 'sulfidi', valence: 2, color: '#78716C', stateLabel: 'Qattiq sulfid', ph: 7.4 },
  Se: { anionName: 'selenidi', valence: 2, color: '#64748B', stateLabel: 'Qattiq selenid', ph: 7.0 },
  Te: { anionName: 'telluridi', valence: 2, color: '#475569', stateLabel: 'Qattiq tellurid', ph: 7.0 },
  F: { anionName: 'ftoridi', valence: 1, color: '#F8FAFC', stateLabel: 'Tuz (ftorid)', ph: 7.2 },
  Cl: { anionName: 'xloridi', valence: 1, color: '#F1F5F9', stateLabel: 'Tuz (xlorid)', ph: 6.8 },
  Br: { anionName: 'bromidi', valence: 1, color: '#FED7AA', stateLabel: 'Tuz (bromid)', ph: 6.9 },
  I: { anionName: 'yodidi', valence: 1, color: '#FEF08A', stateLabel: 'Tuz (yodid)', ph: 7.0 },
  N: { anionName: 'nitridi', valence: 3, color: '#CBD5E1', stateLabel: 'Nitrid', ph: 8.5 },
  P: { anionName: 'fosfidi', valence: 3, color: '#64748B', stateLabel: 'Fosfid', ph: 7.5 },
  C: { anionName: 'karbidi', valence: 4, color: '#334155', stateLabel: 'Qattiq karbid', ph: 7.0 },
  Si: { anionName: 'silitsidi', valence: 4, color: '#64748B', stateLabel: 'Silitsid', ph: 7.0 },
  H: { anionName: 'gidridi', valence: 1, color: '#F1F5F9', stateLabel: 'Qattiq gidrid', ph: 10.5 },
};

function getPeriodicDefById(id: string): PeriodicElementDef | null {
  if (!id.startsWith('cat_')) return null;
  const z = Number(id.slice(4));
  if (Number.isInteger(z) && z >= 1 && z <= 118) {
    return PERIODIC_ELEMENTS_118[z - 1] ?? null;
  }
  return null;
}

function getCompoundPartsById(id: string): {
  cation: PeriodicElementDef;
  anion: (typeof CATALOG_ANIONS)[number];
} | null {
  if (!id.startsWith('cat_')) return null;
  const num = Number(id.slice(4));
  if (!Number.isInteger(num) || num <= 1000 || num > TOTAL_CATALOG_ELEMENTS) return null;
  const offset = num - 1001;
  const variantCount = STRUCTURAL_VARIANTS.length;
  const anionCount = CATALOG_ANIONS.length;
  const anionIdx = Math.floor(offset / variantCount) % anionCount;
  const cationIdx = Math.floor(offset / (variantCount * anionCount)) % CATALOG_CATIONS.length;
  return {
    cation: CATALOG_CATIONS[cationIdx],
    anion: CATALOG_ANIONS[anionIdx],
  };
}

function buildBinaryFormula(symA: string, valA: number, symB: string, valB: number): string {
  const g = gcd(valA, valB);
  const subA = valB / g;
  const subB = valA / g;
  return `${symA}${toSubscript(subA)}${symB}${toSubscript(subB)}`;
}

function formatReactantSym(sym: string): string {
  return DIATOMIC_ELEMENT_SYMBOLS.has(sym) ? `${sym}₂` : sym;
}

function getCleanDisplayName(reagent: Reagent): string {
  return reagent.name.replace(/^#[\d\s]+·\s*/, '');
}

export interface NitrogenThermalProfile {
  phaseLabel: string;
  densityLabel: string;
  boilingPoint: string;
  meltingPoint: string;
  bondEnergy: string;
  chemicalActivityNote: string;
}

export function getNitrogenThermalProfile(temperatureC: number): NitrogenThermalProfile {
  if (temperatureC <= -270) {
    return {
      phaseLabel: 'α-N₂ qattiq kristall (kriogen mo‘rt faza)',
      densityLabel: '1.026 g/sm³ (qattiq)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (N≡N)',
      chemicalActivityNote:
        'Mutlaq nolga yaqin haroratda molekulyar harakat deyarli to‘xtaydi; azot kubik α-kristall panjarada qotib, kuchli mo‘rtlashadi.',
    };
  }
  if (temperatureC <= -210) {
    return {
      phaseLabel: 'Qattiq azot (oq-havorang N₂ kristali)',
      densityLabel: '1.026 g/sm³ (qattiq)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (N≡N)',
      chemicalActivityNote:
        '−210 °C dan pastda azot qattiq kristall holatda bo‘ladi va kimyoviy reaksiyalarga kirishmaydi.',
    };
  }
  if (temperatureC <= -196) {
    return {
      phaseLabel: 'Suyuq azot (kriogen qaynayotgan suyuqlik)',
      densityLabel: '0.808 g/sm³ (suyuq)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (N≡N)',
      chemicalActivityNote:
        '−196 °C .. −209 °C da azot rangsiz kriogen suyuqlikka aylanadi, biqirlab qaynaydi va zich sovuq N₂↑ bug‘i chiqaradi.',
    };
  }
  if (temperatureC < 0) {
    return {
      phaseLabel: 'Sovuq zich azot gazi (N₂↑)',
      densityLabel: '1.4–3.9 g/L (sovuq gaz)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (N≡N)',
      chemicalActivityNote:
        'Qaynash nuqtasidan (−195.8 °C) yuqorida azot bug‘lanib sovuq zich gaz holatiga o‘tadi; past haroratda reaksiyalar sekinlashadi.',
    };
  }
  if (temperatureC < 300) {
    return {
      phaseLabel:
        temperatureC >= 18 && temperatureC <= 26
          ? 'Standart gaz holati (22 °C — faol bug‘lanuvchi inert gaz)'
          : 'Gaz holati (N₂↑)',
      densityLabel: '1.251 g/L (havodan yengilroq, M = 28 g/mol)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (N≡N uch bog‘)',
      chemicalActivityNote:
        '22 °C da azot kuchli N≡N uch bog‘i tufayli ko‘pchilik moddalar (H₂, O₂, Na, Cl₂) uchun inert, lekin bug‘simon gaz bo‘lib kolbadan tarqaladi; faqat Litiy (Li) bilan reaksiyaga kirishadi.',
    };
  }
  if (temperatureC < 1000) {
    return {
      phaseLabel: 'Qizdirilgan faollashayotgan azot gazi (N₂*↑)',
      densityLabel: '0.35–0.65 g/L (issiq gaz)',
      boilingPoint: '−195.8 °C (77.4 K)',
      meltingPoint: '−210.0 °C (63.15 K)',
      bondEnergy: '945 kJ/mol (faollashish energiyasi yetarli)',
      chemicalActivityNote:
        '300–999 °C oralig‘ida N≡N bog‘ini uzish uchun energiya ortadi: Mg/Ca/Ba (≥300 °C), H₂ (≥350 °C Gaber usuli) va Al/Ti (≥800 °C) bilan nitrid hamda ammiak hosil qiladi.',
    };
  }
  return {
    phaseLabel: 'O‘ta yuqori haroratli reaktiv azot gazi (N₂*↑)',
    densityLabel: '0.15–0.28 g/L (o‘ta issiq gaz)',
    boilingPoint: '−195.8 °C (77.4 K)',
    meltingPoint: '−210.0 °C (63.15 K)',
    bondEnergy: '945 kJ/mol (termik dissotsiatsiya boshlanadi)',
    chemicalActivityNote:
      '≥1000 °C da azot Kislorod (O₂ → 2NO↑), Bor (BN), Kremniy (≥1200 °C Si₃N₄) va Uglerod (≥1500 °C (CN)₂↑) bilan ham reaksiyaga kirishadi.',
  };
}

export function findAnyReactionOutcome(
  reagentIds: string[],
  temperatureC: number,
): ReactionOutcome | null {
  // First try mapping known periodic elements to curated reaction IDs
  const mappedIds = reagentIds.map((id) => PERIODIC_TO_CURATED_ID[id] || id);
  const curatedOutcome = findReactionOutcome(mappedIds, temperatureC);
  if (curatedOutcome) return curatedOutcome;

  const hasNitrogen = reagentIds.includes('cat_7');
  const hasHydrogen = reagentIds.includes('cat_1');
  const hasOxygen = reagentIds.includes('cat_8');
  const hasWater = reagentIds.includes('water');

  // Solo Nitrogen (Azot) or multi-reagent Nitrogen chemistry
  if (hasNitrogen) {
    if (reagentIds.length === 1) {
      if (temperatureC <= -270) {
        return {
          id: 'nitrogen_cryo_brittle',
          reagentIds,
          title: 'Kriogen α-azot kristali (−273 °C chegara)',
          formula: `N₂ (qattiq) + sovitish (${temperatureC} °C) → α-N₂ (mo‘rt kristall)`,
          reactionType: 'Kriogen fazaviy o‘tish',
          safetyLevel: 'caution',
          safetyNote: '−270 °C dan pastda ham modda, ham shisha kolba o‘ta mo‘rtlashib sinishi mumkin.',
          resultColor: '#BAE6FD',
          hasBubbles: false,
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Mutlaq nolga yaqin qattiq faza',
          observation: `${temperatureC} °C da azot molekulalari kristall panjarada to‘liq qotib qattiq α-N₂ holatiga o‘tdi.`,
        };
      }
      if (temperatureC <= -210) {
        return {
          id: 'nitrogen_solid',
          reagentIds,
          title: 'Qattiq azot (muzlagan N₂)',
          formula: `N₂ (suyuq) + sovitish (${temperatureC} °C) → N₂ (qattiq kristall)`,
          reactionType: 'Fazaviy o‘tish (Kristallanish, −210 °C)',
          safetyLevel: 'caution',
          safetyNote: 'Kriogen harorat (−210 °C dan past) — azot qattiq oq kristall holatga o‘tdi.',
          resultColor: '#E0F2FE',
          hasBubbles: false,
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Kriogen qattiq faza',
          observation: `−210.0 °C dan pastda azot qattiq oq-havorang kristallarga aylanib, bug‘lanishi deyarli to‘xtadi.`,
        };
      }
      if (temperatureC <= -196) {
        return {
          id: 'nitrogen_liquid',
          reagentIds,
          title: 'Suyuq azot (N₂)',
          formula: `N₂ (gaz) + sovitish (${temperatureC} °C) ⇌ N₂ (suyuq) + N₂↑ (kriogen bug‘)`,
          reactionType: 'Kondensatsiya (Qaynash nuqtasi −195.8 °C)',
          safetyLevel: 'caution',
          safetyNote: 'Suyuq azot (−196 °C) biqirlab qaynaydi va zich sovuq oq bug‘ hosil qiladi.',
          resultColor: '#BAE6FD',
          hasBubbles: true,
          bubbleGas: 'N₂↑ (kriogen bug‘)',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Suyuq azot (−196 °C)',
          observation: `−195.8 °C dan pastda azot rangsiz suyuqlikka (zichligi 0.808 g/sm³) kondensatsiyalanib, yuzasidan sovuq oq bug‘ (N₂↑) chiqarmoqda.`,
          products: [
            { formula: 'N₂ (suyuq)', name: 'Suyuq azot', stateLabel: 'Kriogen suyuqlik' },
            { formula: 'N₂↑', name: 'Sovuq azot bug‘i', stateLabel: 'Gaz' },
          ],
        };
      }
      if (temperatureC < 0) {
        return {
          id: 'nitrogen_cold_gas',
          reagentIds,
          title: 'Sovuq zich azot gazi (N₂↑)',
          formula: `N₂ (suyuq, −195.8 °C) + issiqlik (${temperatureC} °C) → N₂↑ (sovuq gaz)`,
          reactionType: 'Sovuq gaz fazasi',
          safetyLevel: 'safe',
          safetyNote: 'Qaynash harorati (−195.8 °C) dan yuqori bo‘lgani uchun azot allaqachon gaz holatida bug‘lanmoqda.',
          resultColor: '#E0F2FE',
          hasBubbles: true,
          bubbleGas: 'N₂↑ (sovuq gaz)',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Sovuq gaz bug‘lanishi',
          observation: `${temperatureC} °C harorat suvdagi muzlash nuqtasidan past bo‘lsa ham, azot uchun bu qaynash nuqtasidan (−195.8 °C) yuqori — u sovuq zich gaz sifatida bug‘lanib tarqaladi.`,
        };
      }
      if (temperatureC >= 1000) {
        return {
          id: 'nitrogen_high_temp_gas',
          reagentIds,
          title: 'Yuqori haroratli faol azot (N₂*↑)',
          formula: `N₂ (gaz, ${temperatureC} °C) → N₂*↑ (qo‘zg‘algan yuqori haroratli gaz)`,
          reactionType: 'Termik faollashgan gaz fazasi',
          safetyLevel: 'caution',
          safetyNote: '≥1000 °C da N≡N bog‘i zaiflasha boshlaydi: O₂ bilan NO, B/Si/C bilan nitrid va disian hosil qiladi.',
          resultColor: '#DBEAFE',
          hasBubbles: true,
          bubbleGas: 'N₂*↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Faollashgan issiq gaz',
          observation: `${temperatureC} °C da azot molekulalari yuqori kinetik energiyaga ega bo‘lib, Kislorod (O₂ → 2NO↑), Bor (BN), Kremniy (Si₃N₄) va Uglerod ((CN)₂↑) bilan reaksiyaga kirisha oladi.`,
        };
      }
      if (temperatureC >= 300) {
        return {
          id: 'nitrogen_warm_active_gas',
          reagentIds,
          title: 'Qizdirilgan azot gazi (N₂↑)',
          formula: `N₂ (gaz, ${temperatureC} °C) → N₂↑ (faollashayotgan gaz)`,
          reactionType: 'Qizdirilgan gaz fazasi',
          safetyLevel: 'safe',
          safetyNote: '300–999 °C da azot Mg, Ca (≥300 °C), H₂ (≥350 °C) va Al, Ti (≥800 °C) bilan reaksiyaga kirishadi.',
          resultColor: '#DBEAFE',
          hasBubbles: true,
          bubbleGas: 'N₂↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Issiq gaz bug‘lanishi',
          observation: `${temperatureC} °C da azot gazi jadal ko‘tarilib tarqalmoqda. Bu haroratda u Vodorod (≥350 °C da NH₃) hamda Magniy va Kalsiy (≥300 °C da nitridlar) bilan kimyoviy reaksiyaga tayyor.`,
        };
      }
      return {
        id: 'nitrogen_gas_phase',
        reagentIds,
        title: 'Azot (N₂) — 22 °C gaz holati va xossalari',
        formula: `N₂ (gaz, ${temperatureC} °C) → N₂↑ (rangsiz, hidsiz uchuvchi gaz)`,
        reactionType: 'Gaz fazasi (qaynash −195.8 °C, N≡N inert)',
        safetyLevel: 'safe',
        safetyNote: 'Azot −195.8 °C da qaynaydi; 22 °C da u to‘liq gaz holatida bug‘lanib tarqaladi va kuchli N≡N bog‘i (945 kJ/mol) tufayli inert.',
        resultColor: '#DBEAFE',
        hasBubbles: true,
        bubbleGas: 'N₂↑',
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: '22 °C gaz bug‘lanishi',
        observation: `22 °C xona haroratida azot rangsiz, hidsiz, havodan biroz yengil (M = 28 g/mol, zichlik 1.25 g/L) gaz holatida kolbadan bug‘ bo‘lib ko‘tariladi. N≡N uch kovalent bog‘i sababli oddiy sharoitda faqat Litiy (Li) bilan reaksiyaga kirishadi; boshqa reaksiyalar uchun haroratni 300–1000 °C ga ko‘taring yoki −196 °C da suyuq azot oling.`,
        products: [
          { formula: 'N₂↑', name: 'Azot gazi', stateLabel: 'Rangsiz gaz' },
        ],
      };
    }

    // Litiy + Azot + Suv (3-component hydrolysis of lithium nitride)
    if (reagentIds.includes('cat_3') && hasWater) {
      return {
        id: 'nitrogen_lithium_water',
        reagentIds,
        title: 'Litiy va azotning suvli muhitda reaksiyasi',
        formula: '6Li + N₂ → 2Li₃N ; Li₃N + 3H₂O → 3LiOH + NH₃↑ (va 2Li + 2H₂O → 2LiOH + H₂↑)',
        reactionType: 'Ekzotermik nitrid gidrolizi',
        safetyLevel: 'caution',
        safetyNote: 'Kuchli ishqoriy LiOH eritmasi hamda yonuvchi H₂↑ va o‘tkir hidli NH₃↑ gazlari ajralmoqda.',
        resultColor: '#FCA5A5',
        hasBubbles: true,
        bubbleGas: 'NH₃↑ + H₂↑',
        hasPrecipitate: false,
        deltaTemp: 44.0,
        resultingPh: 13.4,
        exothermicLabel: 'Kuchli ekzotermik (+44 °C)',
        observation: 'Litiy va azotdan hosil bo‘lgan litiy nitrid suvda gidrolizlanib ammiak (NH₃↑) va kuchli ishqor (LiOH) hosil qildi!',
        products: [
          { formula: 'LiOH', name: 'Litiy gidroksid', stateLabel: 'Ishqoriy eritma' },
          { formula: 'NH₃↑', name: 'Ammiak gazi', stateLabel: 'O‘tkir hidli gaz' },
          { formula: 'H₂↑', name: 'Vodorod gazi', stateLabel: 'Gaz' },
        ],
      };
    }

    if (hasHydrogen) {
      if (temperatureC <= -196) {
        return {
          id: 'nitrogen_hydrogen_cryo',
          reagentIds,
          title: 'Kriogen azot va vodorod',
          formula: `N₂ (suyuq/qattiq) + H₂ (gaz) (${temperatureC} °C) — reaksiya bormaydi`,
          reactionType: 'Kriogen inert aralashma',
          safetyLevel: 'caution',
          safetyNote: 'Juda past haroratda molekulalar faollashish energiyasiga ega emas.',
          resultColor: '#BAE6FD',
          hasBubbles: true,
          bubbleGas: 'N₂↑ + H₂↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Kriogen faza',
          observation: `${temperatureC} °C da azot suyuq/qattiq kriogen holatga o‘tadi va vodorod bilan umuman reaksiyaga kirishmaydi.`,
        };
      }
      if (temperatureC < 350) {
        return {
          id: 'nitrogen_hydrogen_wait',
          reagentIds,
          title: 'Azot va vodorod (Gaber jarayoni sharti)',
          formula: `N₂ (gaz) + 3H₂ (gaz) (${temperatureC} °C) — ≥350 °C kerak`,
          reactionType: 'Katalitik sintez (faollashish kutilmoqda)',
          safetyLevel: 'safe',
          safetyNote: 'N≡N uch bog‘i juda mustahkam (945 kJ/mol) — reaksiya boshlanishi uchun haroratni ≥350 °C ga oshiring.',
          resultColor: '#E0F2FE',
          hasBubbles: true,
          bubbleGas: 'N₂↑ + H₂↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: '≥350 °C qizdirish kerak',
          observation: `22 °C da azot va vodorod gazlari aralashib bug‘ holatida turibdi, lekin N≡N bog‘ini uzish uchun slayderni kamida 350 °C ga ko‘taring.`,
        };
      }
      return {
        id: 'nitrogen_hydrogen_haber',
        reagentIds,
        title: 'Ammiak sintezi (Gaber-Bosh reaksiyasi)',
        formula: 'N₂ + 3H₂ ⇌ 2NH₃↑ + Q',
        reactionType: 'Qaytar ekzotermik birikish',
        safetyLevel: 'caution',
        safetyNote: 'O‘tkir hidli ishqoriy ammiak (NH₃↑) gazi ajralib chiqmoqda.',
        resultColor: '#BAE6FD',
        hasBubbles: true,
        bubbleGas: 'NH₃↑',
        hasPrecipitate: false,
        deltaTemp: 46.2,
        resultingPh: 10.6,
        exothermicLabel: 'Ekzotermik (+46.2 °C)',
        observation: 'Yuqori haroratda (≥350 °C) azot va vodorod birikib ishqoriy xossali ammiak gazi (NH₃↑) hosil qildi!',
        products: [
          { formula: 'NH₃↑', name: 'Ammiak', stateLabel: 'Ishqoriy gaz' },
        ],
      };
    }

    if (hasOxygen) {
      if (temperatureC <= -196) {
        return {
          id: 'nitrogen_oxygen_cryo',
          reagentIds,
          title: 'Kriogen suyuq havo kondensatsiyasi',
          formula: `N₂ (suyuq) + O₂ (suyuq/gaz) (${temperatureC} °C)`,
          reactionType: 'Kriogen kondensatsiya',
          safetyLevel: 'caution',
          safetyNote: 'Suyuq azot (−195.8 °C) va kislorod (−183 °C) kriogen haroratda aralashma hosil qiladi.',
          resultColor: '#93C5FD',
          hasBubbles: true,
          bubbleGas: 'N₂↑ + O₂↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Kriogen suyuq aralashma',
          observation: `−196 °C atrofida ham azot, ham kislorod kriogen kondensatsiyaga yaqinlashadi, kimyoviy reaksiya esa bormaydi.`,
        };
      }
      if (temperatureC < 1000) {
        return {
          id: 'nitrogen_oxygen_wait',
          reagentIds,
          title: 'Azot va kislorod (havo aralashmasi)',
          formula: `N₂ + O₂ (${temperatureC} °C) — ≥1000 °C da reaksiyaga kirishadi`,
          reactionType: 'Endotermik gaz aralashmasi',
          safetyLevel: 'safe',
          safetyNote: 'Oddiy haroratda azot va kislorod reaksiyaga kirishmaydi (shuning uchun atmosfera havosi barqaror); ≥1000 °C kerak.',
          resultColor: '#DBEAFE',
          hasBubbles: true,
          bubbleGas: 'N₂↑ + O₂↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: '≥1000 °C kerak',
          observation: 'Atmosfera havosidagi kabi N₂ va O₂ 22 °C da birga gaz bug‘i sifatida turadi. 1000 °C ga ko‘tarsangiz endotermik NO sintezi boshlanadi.',
        };
      }
      return {
        id: 'nitrogen_oxygen_no',
        reagentIds,
        title: 'Azot(II) oksid sintezi',
        formula: 'N₂ + O₂ → 2NO↑ (−Q)',
        reactionType: 'Endotermik oksidlanish',
        safetyLevel: 'caution',
        safetyNote: 'Zaharli azot(II) oksidi (NO↑) yuqori haroratda (≥1000 °C) hosil bo‘ldi.',
        resultColor: '#FDE68A',
        hasBubbles: true,
        bubbleGas: 'NO↑',
        hasPrecipitate: false,
        deltaTemp: -18.0,
        resultingPh: 5.5,
        exothermicLabel: 'Endotermik (−18 °C)',
        observation: '1000 °C+ haroratda (chaqmoq yoki elektr yoyi sharoitiga o‘xshash) azot kislorod bilan reaksiyaga kirishib NO↑ gazini hosil qildi.',
        products: [
          { formula: 'NO↑', name: 'Azot(II) oksidi', stateLabel: 'Gaz' },
        ],
      };
    }

    if (reagentIds.includes('cat_3')) {
      if (temperatureC <= -50) {
        return {
          id: 'nitrogen_lithium_cold',
          reagentIds,
          title: 'Litiy va Azot (past haroratda sekinlashgan)',
          formula: `6Li + N₂ (${temperatureC} °C) — reaksiya kriogen sovuqda to‘xtaydi`,
          reactionType: 'Past haroratli tormozlanish',
          safetyLevel: 'safe',
          safetyNote: '−50 °C dan pastda diffuziya keskin pasayib, Li + N₂ reaksiyasi deyarli to‘xtaydi.',
          resultColor: '#E0F2FE',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: true,
          precipitateColor: '#CBD5E1',
          precipitateName: 'Li',
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Sovuqda sekinlashgan',
          observation: `${temperatureC} °C sovuqda litiy va azot o‘rtasidagi reaksiya to‘xtab turibdi. Haroratni 22 °C ga ko‘tarsangiz darhol Li₃N hosil bo‘ladi.`,
        };
      }
      return {
        id: 'nitrogen_lithium',
        reagentIds,
        title: 'Litiy nitrid hosil bo‘lishi',
        formula: '6Li + N₂ → 2Li₃N',
        reactionType: 'Birikish reaksiyasi (22 °C da ham ketadi)',
        safetyLevel: 'caution',
        safetyNote: 'Litiy xona haroratida (22 °C) ham azot bilan reaksiyaga kirishadigan yagona metalldir.',
        resultColor: '#FCA5A5',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#991B1B',
        precipitateName: 'Li₃N',
        deltaTemp: 18.5,
        resultingPh: 12.0,
        exothermicLabel: 'Ekzotermik (+18.5 °C)',
        observation: 'Litiy 22 °C da ham azot gazi bilan ta’sirlashib qizg‘ish-jigarrang litiy nitrid (Li₃N) cho‘kmasini hosil qildi!',
        products: [
          { formula: 'Li₃N', name: 'Litiy nitridi', stateLabel: 'Qizg‘ish-jigarrang cho‘kma' },
        ],
      };
    }

    if (
      reagentIds.includes('cat_12') ||
      reagentIds.includes('cat_20') ||
      reagentIds.includes('cat_56') ||
      reagentIds.includes('cat_38') ||
      reagentIds.includes('cat_4')
    ) {
      const metalSym = reagentIds.includes('cat_12')
        ? 'Mg'
        : reagentIds.includes('cat_20')
          ? 'Ca'
          : reagentIds.includes('cat_56')
            ? 'Ba'
            : reagentIds.includes('cat_38')
              ? 'Sr'
              : 'Be';
      if (temperatureC < 300) {
        return {
          id: `nitrogen_${metalSym}_wait`,
          reagentIds,
          title: `${metalSym} va Azot (nitrid sintezi)`,
          formula: `3${metalSym} + N₂ (${temperatureC} °C) — ≥300 °C qizdiring`,
          reactionType: 'Qizdirish talab etiladi',
          safetyLevel: 'safe',
          safetyNote: '22 °C da oksid pardasi tufayli azot bilan reaksiyaga kirishmaydi; ≥300 °C kerak.',
          resultColor: '#CBD5E1',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: true,
          precipitateColor: '#94A3B8',
          precipitateName: metalSym,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: '≥300 °C kerak',
          observation: `${metalSym} metallini azotda nitridga aylantirish uchun haroratni 300 °C gacha qizdiring.`,
        };
      }
      return {
        id: `nitrogen_${metalSym}_nitride`,
        reagentIds,
        title: `${metalSym} nitrid hosil bo‘lishi`,
        formula: `3${metalSym} + N₂ → ${metalSym}₃N₂`,
        reactionType: 'Yuqori haroratli birikish',
        safetyLevel: 'caution',
        safetyNote: 'Qizdirilganda faol metall azot bilan nitrid hosil qildi.',
        resultColor: '#FEF08A',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#CA8A04',
        precipitateName: `${metalSym}₃N₂`,
        deltaTemp: 28.0,
        resultingPh: 10.5,
        exothermicLabel: 'Ekzotermik (+28 °C)',
        observation: `${metalSym} qizdirilgan azot atmosferasida yonib sarg‘ish ${metalSym}₃N₂ nitridiga aylandi.`,
        products: [
          { formula: `${metalSym}₃N₂`, name: `${metalSym} nitridi`, stateLabel: 'Sarg‘ish qattiq modda' },
        ],
      };
    }

    if (reagentIds.includes('cat_13') || reagentIds.includes('cat_22') || reagentIds.includes('cat_5')) {
      const sym = reagentIds.includes('cat_13')
        ? 'Al'
        : reagentIds.includes('cat_22')
          ? 'Ti'
          : 'B';
      if (temperatureC < 800) {
        return {
          id: `nitrogen_${sym}_wait`,
          reagentIds,
          title: `${sym} va Azot (keramik nitrid sintezi)`,
          formula: `2${sym} + N₂ (${temperatureC} °C) — ≥800 °C qizdiring`,
          reactionType: 'Yuqori haroratli sintez kutilmoqda',
          safetyLevel: 'safe',
          safetyNote: `${sym} bilan azot reaksiyaga kirishishi uchun kamida 800 °C harorat talab qilinadi.`,
          resultColor: '#CBD5E1',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: true,
          precipitateColor: '#64748B',
          precipitateName: sym,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: '≥800 °C kerak',
          observation: `${sym} xona haroratida azotga inert; 800 °C+ da o‘ta qattiq ${sym}N nitridi hosil bo‘ladi.`,
        };
      }
      return {
        id: `nitrogen_${sym}_nitride`,
        reagentIds,
        title: `${sym} nitridi (${sym}N) sintezi`,
        formula: `2${sym} + N₂ → 2${sym}N`,
        reactionType: 'Yuqori haroratli nitridlash',
        safetyLevel: 'caution',
        safetyNote: `Issiqga va yemirilishga o‘ta chidamli ${sym}N keramik moddasi hosil bo‘ldi.`,
        resultColor: sym === 'Ti' ? '#FEF08A' : '#E2E8F0',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: sym === 'Ti' ? '#EAB308' : '#94A3B8',
        precipitateName: `${sym}N`,
        deltaTemp: 24.0,
        resultingPh: 7.0,
        exothermicLabel: 'Ekzotermik (+24 °C)',
        observation:
          sym === 'Ti'
            ? '≥800 °C da titan azot bilan birikib oltin rangli o‘ta qattiq titan nitridi (TiN) hosil qildi!'
            : `≥800 °C da ${sym} azot bilan birikib o‘ta qattiq va issiqbardosh ${sym}N nitridiga aylandi.`,
        products: [
          {
            formula: `${sym}N`,
            name: sym === 'Ti' ? 'Titan nitridi' : sym === 'Al' ? 'Alyuminiy nitridi' : 'Bor nitridi',
            stateLabel: sym === 'Ti' ? 'Oltinrang qattiq keramik' : 'Qattiq keramik modda',
          },
        ],
      };
    }

    if (reagentIds.includes('cat_14')) {
      if (temperatureC < 1200) {
        return {
          id: 'nitrogen_silicon_wait',
          reagentIds,
          title: 'Kremniy va Azot',
          formula: `3Si + 2N₂ (${temperatureC} °C) — ≥1200 °C kerak`,
          reactionType: 'Yuqori harorat talab etiladi',
          safetyLevel: 'safe',
          safetyNote: 'Kremniy azot bilan faqat ≥1200 °C da nitrid hosil qiladi.',
          resultColor: '#CBD5E1',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: true,
          precipitateColor: '#64748B',
          precipitateName: 'Si',
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: '≥1200 °C kerak',
          observation: '1200 °C dan pastda kremniy azotda o‘zgarmaydi.',
        };
      }
      return {
        id: 'nitrogen_silicon_nitride',
        reagentIds,
        title: 'Kremniy nitridi (Si₃N₄) sintezi',
        formula: '3Si + 2N₂ → Si₃N₄',
        reactionType: 'O‘ta yuqori haroratli birikish',
        safetyLevel: 'caution',
        safetyNote: 'Olovbardosh kremniy nitridi (Si₃N₄) keramikasi hosil bo‘ldi.',
        resultColor: '#E2E8F0',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#64748B',
        precipitateName: 'Si₃N₄',
        deltaTemp: 22.0,
        resultingPh: 7.0,
        exothermicLabel: 'Ekzotermik (+22 °C)',
        observation: '≥1200 °C da kremniy azot bilan birikib mustahkam Si₃N₄ keramik moddasiga aylandi.',
        products: [
          { formula: 'Si₃N₄', name: 'Kremniy nitridi', stateLabel: 'Olovbardosh qattiq modda' },
        ],
      };
    }

    if (reagentIds.includes('cat_6')) {
      if (temperatureC < 1500) {
        return {
          id: 'nitrogen_carbon_inert',
          reagentIds,
          title: 'Uglerod va Azot (inert himoya muhiti)',
          formula: `C + N₂ (${temperatureC} °C) — inert muhit (≥1500 °C da disian)`,
          reactionType: 'Inert gaz himoyasi',
          safetyLevel: 'safe',
          safetyNote: 'Azot ko‘mir va grafitni 1500 °C gacha oksidlanishdan himoya qiluvchi inert muhit vazifasini bajaradi.',
          resultColor: '#94A3B8',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: true,
          precipitateColor: '#334155',
          precipitateName: 'C',
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Inert muhit',
          observation: `${temperatureC} °C da uglerod azot bilan reaksiyaga kirishmaydi. ≥1500 °C da disian (CN)₂ hosil bo‘lishi mumkin.`,
        };
      }
      return {
        id: 'nitrogen_carbon_cyanogen',
        reagentIds,
        title: 'Disian (sianogen) hosil bo‘lishi',
        formula: '2C + N₂ → (CN)₂↑ (−Q)',
        reactionType: 'O‘ta yuqori haroratli endotermik sintez',
        safetyLevel: 'caution',
        safetyNote: 'Zaharli disian ((CN)₂↑) gazi 1500 °C+ haroratda hosil bo‘ldi — laboratoriya himoyasi faol.',
        resultColor: '#CBD5E1',
        hasBubbles: true,
        bubbleGas: '(CN)₂↑',
        hasPrecipitate: false,
        deltaTemp: -14.0,
        resultingPh: 7.0,
        exothermicLabel: 'Endotermik (−14 °C)',
        observation: '≥1500 °C elektr yoyi darajasidagi haroratda uglerod va azotdan disian gazi hosil bo‘ldi.',
        products: [
          { formula: '(CN)₂↑', name: 'Disian (sianogen)', stateLabel: 'Gaz' },
        ],
      };
    }

    if (reagentIds.includes('cat_11') || reagentIds.includes('cat_19')) {
      const alkaliSym = reagentIds.includes('cat_11') ? 'Na' : 'K';
      return {
        id: `nitrogen_${alkaliSym}_inert`,
        reagentIds,
        title: `${alkaliSym} va Azot (to‘g‘ridan-to‘g‘ri reaksiya yo‘q)`,
        formula: `${alkaliSym} + N₂ (${temperatureC} °C) → Barqaror nitrid hosil bo‘lmaydi`,
        reactionType: 'Inert azot muhiti',
        safetyLevel: 'safe',
        safetyNote: `Litiy (Li) dan farqli o‘laroq, ${alkaliSym} oddiy va yuqori haroratlarda ham azot bilan barqaror nitrid hosil qilmaydi.`,
        resultColor: '#E2E8F0',
        hasBubbles: temperatureC > -210,
        bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
        hasPrecipitate: true,
        precipitateColor: '#CBD5E1',
        precipitateName: alkaliSym,
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Reaksiyaga kirishmaydi',
        observation: `${alkaliSym} bilan azot gazi (N₂↑) o‘zaro ta’sirlashmaydi; shu sababli azot faol ishqoriy metallarni saqlashda inert muhit sifatida ishlatiladi.`,
      };
    }

    if (reagentIds.includes('cat_9') || reagentIds.includes('cat_17')) {
      const halSym = reagentIds.includes('cat_9') ? 'F₂' : 'Cl₂';
      return {
        id: `nitrogen_${halSym}_no_direct`,
        reagentIds,
        title: `Azot va ${halSym} (to‘g‘ridan-to‘g‘ri birikmaydi)`,
        formula: `N₂ + ${halSym} (${temperatureC} °C) → N₂↑ + ${halSym}↑`,
        reactionType: 'Inert gaz aralashmasi',
        safetyLevel: 'caution',
        safetyNote: 'Galogen gazi zaharli, lekin kuchli N≡N uch bog‘i tufayli azot bilan to‘g‘ridan-to‘g‘ri reaksiyaga kirishmaydi.',
        resultColor: reagentIds.includes('cat_9') ? '#FEF08A' : '#BEF264',
        hasBubbles: true,
        bubbleGas: `N₂↑ + ${halSym}↑`,
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: 3.5,
        exothermicLabel: 'Gaz aralashmasi',
        observation: `Azot ${halSym} bilan oddiy qizdirishda to‘g‘ridan-to‘g‘ri reaksiyaga kirishmaydi va gaz aralashmasi bo‘lib ko‘tariladi.`,
      };
    }

    if (hasWater && reagentIds.length === 2) {
      if (temperatureC <= 0) {
        return {
          id: 'nitrogen_water_frozen',
          reagentIds,
          title: 'Muzlagan suv va azot gazi',
          formula: 'N₂ (gaz) + H₂O (muz, ≤0 °C) → Muz yuzasidan N₂↑ chiqishi',
          reactionType: 'Muzlash va gaz ajralishi',
          safetyLevel: 'safe',
          safetyNote: 'Suv muzga aylanganida erigan ozgina azot ham siqib chiqariladi.',
          resultColor: '#E0F2FE',
          hasBubbles: temperatureC > -210,
          bubbleGas: temperatureC > -210 ? 'N₂↑' : undefined,
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Suv muzlagan · N₂ gaz',
          observation: `${temperatureC} °C da suv muzlaydi, ammo azot (qaynash nuqtasi −195.8 °C) gaz holatida qolib kolba yuqorisiga ko‘tariladi.`,
        };
      }
      if (temperatureC >= 100) {
        return {
          id: 'nitrogen_water_boiling',
          reagentIds,
          title: 'Qaynayotgan suvdan azotning degazatsiyasi',
          formula: 'N₂ (aq) + H₂O (100 °C+) → N₂↑ + H₂O↑',
          reactionType: 'Termik degazatsiya va qaynash',
          safetyLevel: 'safe',
          safetyNote: 'Harorat oshgani sayin gazlarning suvda eruvchanligi nolga tushadi.',
          resultColor: '#BAE6FD',
          hasBubbles: true,
          bubbleGas: 'N₂↑ + H₂O↑',
          hasPrecipitate: false,
          deltaTemp: 0,
          resultingPh: 7.0,
          exothermicLabel: 'Qaynash + degazatsiya',
          observation: `${temperatureC} °C da suv biqirlab qaynaydi va erigan azot pufakchalari ham suv bug‘i bilan birga jadal chiqib ketadi.`,
        };
      }
      return {
        id: 'nitrogen_water',
        reagentIds,
        title: 'Azot gazining suvdan o‘tishi (22 °C)',
        formula: 'N₂ (gaz) + H₂O (suyuq) ⇌ N₂ (aq, juda oz) + N₂↑',
        reactionType: 'Gaz-suyuqlik muvozanati',
        safetyLevel: 'safe',
        safetyNote: '22 °C da azot suvda juda kam eriydi (~20 mg/L) va pufakchalar shaklida bug‘lanib chiqadi.',
        resultColor: '#DBEAFE',
        hasBubbles: true,
        bubbleGas: 'N₂↑',
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Gaz ajralib chiqmoqda',
        observation: '22 °C da azot suv bilan reaksiyaga kirishmaydi, juda kam qismi eriydi va asosiy qismi N₂↑ pufakchalari bo‘lib yuqoriga ko‘tariladi.',
      };
    }
  }

  // Solo gas elements (e.g. H, He, O, F, Ne, Cl, Ar...)
  if (reagentIds.length === 1) {
    const solo = findAnyReagentById(reagentIds[0]);
    if (solo && solo.state === 'Gaz') {
      return {
        id: `gas_phase_${solo.id}`,
        reagentIds,
        title: `${solo.name} (${solo.formula}) — Gaz holati`,
        formula: `${solo.formula} (gaz, ${temperatureC} °C) → ${solo.formula}↑ (bug‘lanish)`,
        reactionType: 'Gaz fazasi',
        safetyLevel: solo.safetyTier === 'hazard' ? 'caution' : 'safe',
        safetyNote: `${solo.name} xona haroratida (22 °C) gaz holatida bo‘lib, doimiy bug‘lanib harakatlanadi.`,
        resultColor: solo.liquidColor,
        hasBubbles: true,
        bubbleGas: `${solo.formula}↑`,
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: solo.ph,
        exothermicLabel: 'Gaz bug‘lanishi',
        observation: `${solo.name} (${solo.formula}) ${temperatureC} °C da gaz holatida kolbadan yuqoriga ko‘tarilib tarqalmoqda.`,
        products: [
          {
            formula: `${formatReactantSym(solo.formula)}↑`,
            name: getCleanDisplayName(solo),
            stateLabel: 'Gaz holati',
          },
        ],
      };
    }
    return null;
  }

  // Multi-reagent Universal Chemistry Synthesis Engine
  const resolvedList = reagentIds
    .map((id) => ({ id, reagent: findAnyReagentById(id) }))
    .filter((item): item is { id: string; reagent: Reagent } => Boolean(item.reagent));

  if (resolvedList.length < 2) return null;

  const nonWaterItems = resolvedList.filter((item) => item.id !== 'water');

  // 1. Check Indicator (Litmus or Phenolphthalein) with ANY substance or mixture
  const hasLitmus = reagentIds.includes('litmus');
  const hasPhenol = reagentIds.includes('phenolphthalein');
  const otherForIndicator = nonWaterItems.filter(
    (item) => item.id !== 'litmus' && item.id !== 'phenolphthalein',
  );
  if ((hasLitmus || hasPhenol) && otherForIndicator.length > 0) {
    const avgPh =
      otherForIndicator.reduce((sum, x) => sum + x.reagent.ph, 0) / otherForIndicator.length;
    const names = otherForIndicator.map((x) => x.reagent.formula).join(' + ');
    if (hasLitmus) {
      const isAcid = avgPh < 6.4;
      const isBase = avgPh > 7.6;
      return {
        id: `ind_litmus_${reagentIds.join('_')}`,
        reagentIds,
        title: isAcid
          ? `Lakmus kislotali muhitni aniqladi (${names})`
          : isBase
            ? `Lakmus ishqoriy muhitni aniqladi (${names})`
            : `Lakmus neytral muhitni ko‘rsatdi (${names})`,
        formula: `${names} + Lakmus → ${isAcid ? 'Qizil muhit' : isBase ? 'Ko‘k muhit' : 'Binafsha (neytral)'} (pH ≈ ${avgPh.toFixed(1)})`,
        reactionType: 'Sifat indikator reaksiyasi',
        safetyLevel: 'safe',
        safetyNote: isAcid
          ? 'Kislotali muhitda lakmus qizaradi.'
          : isBase
            ? 'Ishqoriy muhitda lakmus ko‘karadi.'
            : 'Neytral muhitda lakmus binafsha rangini saqlaydi.',
        resultColor: isAcid ? '#E11D48' : isBase ? '#2563EB' : '#7C3AED',
        hasBubbles: false,
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: Number(avgPh.toFixed(1)),
        exothermicLabel: 'Indikator o‘zgarishi',
        observation: `${names} muhiti tekshirildi: eritma pH ≈ ${avgPh.toFixed(1)} bo‘lgani uchun lakmus ${
          isAcid ? 'qizil' : isBase ? 'ko‘k' : 'binafsha'
        } rangga kirdi.`,
        products: [
          {
            formula: isAcid ? 'Qizil lakmus (H₃O⁺)' : isBase ? 'Ko‘k lakmus (OH⁻)' : 'Neytral lakmus',
            name: isAcid
              ? 'Kislotali muhit indikatori'
              : isBase
                ? 'Ishqoriy muhit indikatori'
                : 'Neytral indikator eritmasi',
            stateLabel: isAcid ? 'Qizil eritma' : isBase ? 'Ko‘k eritma' : 'Binafsha eritma',
          },
        ],
      };
    }
    if (hasPhenol) {
      const isBase = avgPh >= 8.2;
      return {
        id: `ind_phenol_${reagentIds.join('_')}`,
        reagentIds,
        title: isBase
          ? `Fenolftalein ishqoriy muhitda rangini o‘zgartirdi (${names})`
          : `Fenolftalein muhitni ko‘rsatdi (${names})`,
        formula: `${names} + C₂₀H₁₄O₄ → ${isBase ? 'Malina-pushti rang (OH⁻)' : 'Rangsiz eritma (pH < 8.2)'}`,
        reactionType: 'Indikator testi',
        safetyLevel: 'safe',
        safetyNote: 'Fenolftalein faqat ishqoriy muhitda (pH ≥ 8.2) pushti-malina rangga kiradi.',
        resultColor: isBase ? '#DB2777' : '#F8FAFC',
        hasBubbles: false,
        hasPrecipitate: false,
        deltaTemp: 0,
        resultingPh: Number(avgPh.toFixed(1)),
        exothermicLabel: 'Indikator testi',
        observation: isBase
          ? `${names} ishqoriy muhit (pH ${avgPh.toFixed(1)}) hosil qilgani sababli eritma to‘q pushti rangga kirdi.`
          : `${names} muhiti pH ${avgPh.toFixed(1)} (< 8.2) bo‘lgani uchun fenolftalein rangsiz qoldi.`,
        products: [
          {
            formula: isBase ? 'Ind²⁻ (pushti)' : 'H₂Ind (rangsiz)',
            name: isBase ? 'Malina-pushti fenolftalein shakli' : 'Rangsiz neytral/kislotali eritma',
            stateLabel: isBase ? 'To‘q pushti eritma' : 'Shaffof eritma',
          },
        ],
      };
    }
  }

  // 2. Two-Element Real Periodic Table Reactions (e.g. H + O -> H₂O, Na + Cl -> NaCl, Fe + S -> FeS, Al + O -> Al₂O₃, etc.)
  const periodicPair =
    nonWaterItems.length === 2
      ? [getPeriodicDefById(nonWaterItems[0].id), getPeriodicDefById(nonWaterItems[1].id)]
      : [null, null];

  if (periodicPair[0] && periodicPair[1] && !hasWater) {
    const [elA, elB] = periodicPair;
    const symSet = new Set([elA.symbol, elB.symbol]);

    // Noble gas check
    if (NOBLE_GASES.has(elA.symbol) || NOBLE_GASES.has(elB.symbol)) {
      const noble = NOBLE_GASES.has(elA.symbol) ? elA : elB;
      const partner = noble === elA ? elB : elA;
      return {
        id: `noble_inert_${elA.symbol}_${elB.symbol}`,
        reagentIds,
        title: `${noble.name} va ${partner.name} — inert gaz aralashmasi`,
        formula: `${formatReactantSym(elA.symbol)} + ${formatReactantSym(elB.symbol)} → Kimyoviy reaksiya bormaydi`,
        reactionType: 'Inert gaz tizimi (reaksiyasiz)',
        safetyLevel: 'safe',
        safetyNote: `${noble.name} (${noble.symbol}) tashqi elektron qobig‘i to‘lganligi sababli barqaror inert gazdir.`,
        resultColor: partner.color,
        hasBubbles: true,
        bubbleGas: `${noble.symbol}↑`,
        hasPrecipitate: partner.state === 'Metall' || partner.state === 'Qattiq',
        precipitateColor: partner.color,
        precipitateName: partner.symbol,
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Reaksiya bormaydi',
        observation: `${noble.name} (${noble.symbol}) kimyoviy jihatdan inert bo‘lgani uchun ${partner.name} (${partner.symbol}) bilan yangi modda hosil qilmadi; ikkala modda o‘z holida qoldi.`,
        products: [
          {
            formula: `${formatReactantSym(elA.symbol)} + ${formatReactantSym(elB.symbol)}`,
            name: 'O‘zaro reaksiyaga kirishmagan aralashma',
            stateLabel: 'Fizik aralashma',
          },
        ],
      };
    }

    // Special iconic reactions
    if (symSet.has('H') && symSet.has('O')) {
      return {
        id: 'elem_h_o_water',
        reagentIds,
        title: 'Vodorod va kisloroddan suv sintezi',
        formula: '2H₂ + O₂ → 2H₂O + Q',
        reactionType: 'Ekzotermik birikish (Sintez)',
        safetyLevel: 'caution',
        safetyNote: 'Haqiqiy sharoitda uchqun yoki yuqori haroratda qaldiroq gaz chaqnashi bilan suv hosil bo‘ladi.',
        resultColor: '#BAE6FD',
        hasBubbles: false,
        hasPrecipitate: false,
        deltaTemp: 95.0,
        resultingPh: 7.0,
        exothermicLabel: 'Kuchli ekzotermik (+95 °C)',
        observation: 'Vodorod va kislorod molekulalari o‘zaro birikib yangi modda — toza suv (H₂O) hosil qildi!',
        products: [
          { formula: 'H₂O', name: 'Suv (Vodorod oksidi)', stateLabel: 'Suyuqlik / bug‘' },
        ],
      };
    }

    if (symSet.has('C') && symSet.has('O')) {
      return {
        id: 'elem_c_o_co2',
        reagentIds,
        title: 'Uglerod va kisloroddan karbonat angidrid hosil bo‘lishi',
        formula: 'C + O₂ → CO₂↑ + Q',
        reactionType: 'Yonish (Oksidlanish)',
        safetyLevel: 'caution',
        safetyNote: 'Uglerod kislorodda yonib karbonat angidrid gaziga aylanadi.',
        resultColor: '#E2E8F0',
        hasBubbles: true,
        bubbleGas: 'CO₂↑',
        hasPrecipitate: false,
        deltaTemp: 62.0,
        resultingPh: 5.6,
        exothermicLabel: 'Ekzotermik (+62 °C)',
        observation: 'Uglerod kislorod bilan birikib rangsiz karbonat angidrid gazi (CO₂↑) hosil qildi.',
        products: [
          { formula: 'CO₂↑', name: 'Uglerod(IV) oksid (karbonat angidrid)', stateLabel: 'Gaz' },
        ],
      };
    }

    if (symSet.has('S') && symSet.has('O')) {
      return {
        id: 'elem_s_o_so2',
        reagentIds,
        title: 'Oltingugurtning kislorodda yonishi',
        formula: 'S + O₂ → SO₂↑ + Q',
        reactionType: 'Birikish (Oksidlanish)',
        safetyLevel: 'caution',
        safetyNote: 'O‘tkir hidli oltingugurt(IV) oksidi (SO₂↑) gazi ajraladi.',
        resultColor: '#FEF9C3',
        hasBubbles: true,
        bubbleGas: 'SO₂↑',
        hasPrecipitate: false,
        deltaTemp: 44.0,
        resultingPh: 4.0,
        exothermicLabel: 'Ekzotermik (+44 °C)',
        observation: 'Oltingugurt kislorod bilan birikib oltingugurt(IV) oksidi (SO₂↑) gazini hosil qildi.',
        products: [
          { formula: 'SO₂↑', name: 'Oltingugurt(IV) oksidi', stateLabel: 'O‘tkir hidli gaz' },
        ],
      };
    }

    if (symSet.has('P') && symSet.has('O')) {
      return {
        id: 'elem_p_o_p2o5',
        reagentIds,
        title: 'Fosfor va kisloroddan fosfor(V) oksid sintezi',
        formula: '4P + 5O₂ → 2P₂O₅↓ + Q',
        reactionType: 'Birikish (Oksidlanish)',
        safetyLevel: 'caution',
        safetyNote: 'Oq quyuq tutun ko‘rinishida fosfor(V) oksid (P₂O₅) hosil bo‘ladi.',
        resultColor: '#F8FAFC',
        hasBubbles: true,
        bubbleGas: 'P₂O₅ (tutun)',
        hasPrecipitate: true,
        precipitateColor: '#F1F5F9',
        precipitateName: 'P₂O₅',
        deltaTemp: 72.0,
        resultingPh: 3.0,
        exothermicLabel: 'Kuchli ekzotermik (+72 °C)',
        observation: 'Fosfor kislorod bilan shiddatli birikib oq qattiq fosfor(V) oksidi (P₂O₅) hosil qildi.',
        products: [
          { formula: 'P₂O₅', name: 'Fosfor(V) oksidi', stateLabel: 'Oq kukun / tutun' },
        ],
      };
    }

    if (symSet.has('Si') && symSet.has('O')) {
      return {
        id: 'elem_si_o_sio2',
        reagentIds,
        title: 'Kremniy va kisloroddan kremniy(IV) oksid hosil bo‘lishi',
        formula: 'Si + O₂ → SiO₂',
        reactionType: 'Oksidlanish',
        safetyLevel: 'safe',
        safetyNote: 'Kremniy dioksid (kvars / qum asosiy tarkibi) hosil bo‘ladi.',
        resultColor: '#E2E8F0',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#CBD5E1',
        precipitateName: 'SiO₂',
        deltaTemp: 34.0,
        resultingPh: 7.0,
        exothermicLabel: 'Ekzotermik (+34 °C)',
        observation: 'Kremniy va kisloroddan qattiq kremniy(IV) oksidi (SiO₂) hosil bo‘ldi.',
        products: [
          { formula: 'SiO₂', name: 'Kremniy(IV) oksid (kvars)', stateLabel: 'Qattiq kristall' },
        ],
      };
    }

    if (symSet.has('H') && symSet.has('S')) {
      return {
        id: 'elem_h_s_h2s',
        reagentIds,
        title: 'Vodorod va oltingugurtdan vodorod sulfid hosil bo‘lishi',
        formula: 'H₂ + S → H₂S↑',
        reactionType: 'Birikish reaksiyasi',
        safetyLevel: 'caution',
        safetyNote: 'Palag‘da tuxum hidli zaharli vodorod sulfid (H₂S↑) gazi hosil bo‘ladi.',
        resultColor: '#FEF9C3',
        hasBubbles: true,
        bubbleGas: 'H₂S↑',
        hasPrecipitate: false,
        deltaTemp: 6.0,
        resultingPh: 4.8,
        exothermicLabel: 'Kuchsiz ekzotermik (+6 °C)',
        observation: 'Vodorod va oltingugurt birikib vodorod sulfid gazi (H₂S↑) hosil qildi.',
        products: [
          { formula: 'H₂S↑', name: 'Vodorod sulfid', stateLabel: 'Gaz' },
        ],
      };
    }

    if (symSet.has('H') && symSet.has('C')) {
      return {
        id: 'elem_h_c_ch4',
        reagentIds,
        title: 'Uglerod va vodoroddan metan sintezi',
        formula: 'C + 2H₂ → CH₄↑',
        reactionType: 'Birikish (Gidrogenlash)',
        safetyLevel: 'caution',
        safetyNote: 'Yuqori harorat va bosimda uglerod vodorod bilan metan hosil qiladi.',
        resultColor: '#E0F2FE',
        hasBubbles: true,
        bubbleGas: 'CH₄↑',
        hasPrecipitate: false,
        deltaTemp: 14.0,
        resultingPh: 7.0,
        exothermicLabel: 'Ekzotermik (+14 °C)',
        observation: 'Uglerod va vodoroddan tabiiy gazning asosiy tarkibiy qismi — metan (CH₄↑) hosil bo‘ldi.',
        products: [
          { formula: 'CH₄↑', name: 'Metan', stateLabel: 'Yonuvchi gaz' },
        ],
      };
    }

    if (symSet.has('H') && (symSet.has('F') || symSet.has('Cl') || symSet.has('Br') || symSet.has('I'))) {
      const hal = elA.symbol === 'H' ? elB : elA;
      const halNames: Record<string, string> = {
        F: 'Vodorod ftorid (ftorid kislota gazi)',
        Cl: 'Vodorod xlorid (xlorid kislota gazi)',
        Br: 'Vodorod bromid',
        I: 'Vodorod yodid',
      };
      return {
        id: `elem_h_${hal.symbol}`,
        reagentIds,
        title: `Vodorod va ${hal.name.toLowerCase()}dan H${hal.symbol} sintezi`,
        formula: `H₂ + ${hal.symbol}₂ → 2H${hal.symbol}↑`,
        reactionType: 'Birikish reaksiyasi',
        safetyLevel: 'caution',
        safetyNote: `H${hal.symbol} gazi suvda eriganda kuchli kislota hosil qiladi.`,
        resultColor: hal.color,
        hasBubbles: true,
        bubbleGas: `H${hal.symbol}↑`,
        hasPrecipitate: false,
        deltaTemp: 28.0,
        resultingPh: 1.5,
        exothermicLabel: 'Ekzotermik (+28 °C)',
        observation: `Vodorod va ${hal.name.toLowerCase()} o‘zaro birikib H${hal.symbol}↑ gazini hosil qildi.`,
        products: [
          {
            formula: `H${hal.symbol}↑`,
            name: halNames[hal.symbol] || `Vodorod ${hal.name.toLowerCase()}`,
            stateLabel: 'Kislotali gaz',
          },
        ],
      };
    }

    // Specific famous alloys & metal-nonmetal pairs
    if (symSet.has('Cu') && symSet.has('Zn')) {
      return {
        id: 'alloy_brass_cu_zn',
        reagentIds,
        title: 'Mis va ruxdan Latun qotishmasi hosil bo‘lishi',
        formula: 'Cu + Zn → Cu–Zn (Latun / Jez qotishmasi)',
        reactionType: 'Metall qotishma hosil bo‘lishi',
        safetyLevel: 'safe',
        safetyNote: 'Mis va rux qotishmasi sariq tusli mustahkam latun (jez) hosil qiladi.',
        resultColor: '#FACC15',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#EAB308',
        precipitateName: 'Latun (Cu–Zn)',
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Qotishma tizimi',
        observation: 'Mis va rux birikib oltinsimon sariq rangli Latun (Cu–Zn) qotishmasini hosil qildi!',
        products: [
          { formula: 'Cu–Zn', name: 'Latun (mis-rux qotishmasi)', stateLabel: 'Sariq metall qotishma' },
        ],
      };
    }

    if (symSet.has('Cu') && symSet.has('Sn')) {
      return {
        id: 'alloy_bronze_cu_sn',
        reagentIds,
        title: 'Mis va qalaydan Bronza qotishmasi hosil bo‘lishi',
        formula: 'Cu + Sn → Cu–Sn (Bronza qotishmasi)',
        reactionType: 'Metall qotishma hosil bo‘lishi',
        safetyLevel: 'safe',
        safetyNote: 'Mis va qalay qadimdan ma’lum mustahkam bronza qotishmasini beradi.',
        resultColor: '#D97706',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#B45309',
        precipitateName: 'Bronza (Cu–Sn)',
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Qotishma tizimi',
        observation: 'Mis va qalay birgalikda jigarrang-oltin tusli Bronza (Cu–Sn) qotishmasini hosil qildi!',
        products: [
          { formula: 'Cu–Sn', name: 'Bronza (mis-qalay qotishmasi)', stateLabel: 'Qattiq metall qotishma' },
        ],
      };
    }

    if (symSet.has('Fe') && symSet.has('C')) {
      return {
        id: 'alloy_steel_fe_c',
        reagentIds,
        title: 'Temir va ugleroddan Po‘lat / Cho‘yan hosil bo‘lishi',
        formula: 'Fe + C → Fe–C / Fe₃C (Po‘lat va Sementit)',
        reactionType: 'Qotishma va karbid hosil bo‘lishi',
        safetyLevel: 'safe',
        safetyNote: 'Uglerod ulushiga qarab mustahkam po‘lat (<2% C) yoki cho‘yan (>2% C) olinadi.',
        resultColor: '#64748B',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#475569',
        precipitateName: 'Po‘lat (Fe–C)',
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Metallurgik qotishma',
        observation: 'Temir va uglerod birikib mustahkam po‘lat (Fe–C) hamda temir karbidi (Fe₃C) hosil qildi!',
        products: [
          { formula: 'Fe–C (Fe₃C)', name: 'Po‘lat / Cho‘yan (temir karbidi)', stateLabel: 'Mustahkam metall qotishma' },
        ],
      };
    }

    // General Metal + Nonmetal synthesis across all 118 elements!
    const aIsNonmetal = NONMETAL_SYMBOLS.has(elA.symbol);
    const bIsNonmetal = NONMETAL_SYMBOLS.has(elB.symbol);

    if (aIsNonmetal !== bIsNonmetal) {
      const metal = aIsNonmetal ? elB : elA;
      const nonmetal = aIsNonmetal ? elA : elB;
      const anionInfo = NONMETAL_ANION_META[nonmetal.symbol];
      if (anionInfo) {
        const metalVal = ELEMENT_VALENCE_MAP[metal.symbol] ?? 2;
        const productFormula = buildBinaryFormula(
          metal.symbol,
          metalVal,
          nonmetal.symbol,
          anionInfo.valence,
        );
        const productName =
          productFormula === 'NaCl'
            ? 'Natriy xlorid (osh tuzi)'
            : `${metal.name} ${anionInfo.anionName}`;
        const isReactiveExothermic =
          ALKALI_METALS.has(metal.symbol) ||
          ALKALINE_EARTH_METALS.has(metal.symbol) ||
          ['F', 'Cl', 'O'].includes(nonmetal.symbol);

        return {
          id: `binary_${metal.symbol}_${nonmetal.symbol}`,
          reagentIds,
          title: `${metal.name} va ${nonmetal.name.toLowerCase()} reaksiyasi`,
          formula: `${formatReactantSym(metal.symbol)} + ${formatReactantSym(nonmetal.symbol)} → ${productFormula}`,
          reactionType: 'Birikish (Sintez reaksiyasi)',
          safetyLevel:
            metal.safetyTier === 'hazard' || nonmetal.safetyTier === 'hazard' ? 'caution' : 'safe',
          safetyNote: `${metal.name} va ${nonmetal.name.toLowerCase()} o‘zaro birikib ${productFormula} birikmasini hosil qildi.`,
          resultColor: anionInfo.color,
          hasBubbles: false,
          hasPrecipitate: true,
          precipitateColor: anionInfo.color === '#F8FAFC' ? '#CBD5E1' : anionInfo.color,
          precipitateName: productFormula,
          deltaTemp: isReactiveExothermic ? 26.0 : 8.0,
          resultingPh: anionInfo.ph,
          exothermicLabel: isReactiveExothermic ? 'Ekzotermik (+26 °C)' : 'Ekzotermik (+8 °C)',
          observation: `${metal.name} (${metal.symbol}) va ${nonmetal.name.toLowerCase()} (${nonmetal.symbol}) o‘zaro birikib yangi modda — ${productName} (${productFormula}) hosil qildi!`,
          products: [
            {
              formula: productFormula,
              name: productName,
              stateLabel: anionInfo.stateLabel,
            },
          ],
        };
      }
    }

    // Two metals -> Alloy / Amalgam
    if (!aIsNonmetal && !bIsNonmetal) {
      const hasHg = symSet.has('Hg');
      const otherMetal = elA.symbol === 'Hg' ? elB : elA;
      const alloyName = hasHg
        ? `${otherMetal.name} amalgamasi`
        : `${elA.name}–${elB.name} qotishmasi`;
      const alloyFormula = `${elA.symbol}–${elB.symbol}`;
      return {
        id: `alloy_${elA.symbol}_${elB.symbol}`,
        reagentIds,
        title: `${alloyName} hosil bo‘lishi`,
        formula: `${elA.symbol} + ${elB.symbol} → ${alloyFormula} (${hasHg ? 'Amalgama' : 'Qotishma'})`,
        reactionType: hasHg ? 'Amalgama hosil bo‘lishi' : 'Metall qotishma hosil bo‘lishi',
        safetyLevel: elA.safetyTier === 'hazard' || elB.safetyTier === 'hazard' ? 'caution' : 'safe',
        safetyNote: hasHg
          ? 'Simob boshqa metallar bilan suyuq yoki pastasimon amalgama hosil qiladi.'
          : 'Ikki metall aralashib yangi xossali metall qotishmasini hosil qiladi.',
        resultColor: elA.color === '#FACC15' || elB.color === '#FACC15' ? '#FDE047' : '#CBD5E1',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: elA.color,
        precipitateName: alloyFormula,
        deltaTemp: 0,
        resultingPh: 7.0,
        exothermicLabel: 'Metall tizimi',
        observation: `${elA.name} va ${elB.name} birlashtirilib ${alloyName} (${alloyFormula}) hosil qilindi.`,
        products: [
          {
            formula: alloyFormula,
            name: alloyName,
            stateLabel: hasHg ? 'Amalgama' : 'Metall qotishma',
          },
        ],
      };
    }

    // Two nonmetals -> Covalent binary compound
    const valA = ELEMENT_VALENCE_MAP[elA.symbol] ?? 2;
    const valB = ELEMENT_VALENCE_MAP[elB.symbol] ?? 2;
    const covFormula = buildBinaryFormula(elA.symbol, valA, elB.symbol, valB);
    return {
      id: `cov_${elA.symbol}_${elB.symbol}`,
      reagentIds,
      title: `${elA.name} va ${elB.name.toLowerCase()} birikishi`,
      formula: `${formatReactantSym(elA.symbol)} + ${formatReactantSym(elB.symbol)} → ${covFormula}`,
      reactionType: 'Kovalent birikish reaksiyasi',
      safetyLevel: elA.safetyTier === 'hazard' || elB.safetyTier === 'hazard' ? 'caution' : 'safe',
      safetyNote: 'Ikki nometall o‘rtasida kovalent bog‘li birikma hosil bo‘ldi.',
      resultColor: elB.color,
      hasBubbles: elA.state === 'Gaz' && elB.state === 'Gaz',
      bubbleGas: elA.state === 'Gaz' && elB.state === 'Gaz' ? `${covFormula}↑` : undefined,
      hasPrecipitate: elA.state === 'Qattiq' && elB.state === 'Qattiq',
      precipitateColor: elA.color,
      precipitateName: covFormula,
      deltaTemp: 12.0,
      resultingPh: 6.0,
      exothermicLabel: 'Ekzotermik (+12 °C)',
      observation: `${elA.name} va ${elB.name.toLowerCase()} birikib kovalent modda — ${covFormula} hosil qildi.`,
      products: [
        {
          formula: covFormula,
          name: `${elA.name} ${elB.name.toLowerCase()}li birikmasi`,
          stateLabel: elA.state === 'Gaz' && elB.state === 'Gaz' ? 'Gaz' : 'Kovalent birikma',
        },
      ],
    };
  }

  // 3. Curated Acid / Base / Salt + Any Periodic Metal (e.g., Mg + HCl, Al + H₂SO₄, AgNO₃ + Cl/Br/I)
  const hasHCl = reagentIds.includes('hcl');
  const hasH2SO4 = reagentIds.includes('h2so4_conc');
  const hasVinegar = reagentIds.includes('vinegar');
  const hasAgNO3 = reagentIds.includes('agno3');
  const hasCuSO4 = reagentIds.includes('copper_sulfate');

  if (nonWaterItems.length === 2 && (hasHCl || hasH2SO4 || hasVinegar)) {
    const acidId = hasHCl ? 'hcl' : hasH2SO4 ? 'h2so4_conc' : 'vinegar';
    const otherItem = nonWaterItems.find((item) => item.id !== acidId);
    const metalDef = otherItem ? getPeriodicDefById(otherItem.id) : null;
    if (metalDef && !NONMETAL_SYMBOLS.has(metalDef.symbol) && !NOBLE_GASES.has(metalDef.symbol)) {
      if (ACTIVE_ACID_REACTING_METALS.has(metalDef.symbol)) {
        const val = ELEMENT_VALENCE_MAP[metalDef.symbol] ?? 2;
        if (acidId === 'hcl') {
          const saltFormula = `${metalDef.symbol}Cl${toSubscript(val)}`;
          const saltName = `${metalDef.name} xlorid`;
          return {
            id: `acid_hcl_${metalDef.symbol}`,
            reagentIds,
            title: `${metalDef.name} va xlorid kislota reaksiyasi`,
            formula: `${metalDef.symbol} + ${val > 1 ? val : ''}HCl → ${saltFormula} + H₂↑`,
            reactionType: 'O‘rin olish (Tuz va vodorod olish)',
            safetyLevel: ALKALI_METALS.has(metalDef.symbol) ? 'hazard_blocked' : 'caution',
            safetyNote: 'Metall kislotadan vodorod gazini siqib chiqaradi.',
            resultColor: '#E0F2FE',
            hasBubbles: true,
            bubbleGas: 'H₂↑',
            hasPrecipitate: false,
            deltaTemp: ALKALI_METALS.has(metalDef.symbol) ? 65 : 16,
            resultingPh: 3.5,
            exothermicLabel: 'Ekzotermik',
            observation: `${metalDef.name} xlorid kislotada erib ${saltName} (${saltFormula}) tuzi va vodorod (H₂↑) gazini hosil qildi!`,
            products: [
              { formula: saltFormula, name: saltName, stateLabel: 'Eritma' },
              { formula: 'H₂↑', name: 'Vodorod gazi', stateLabel: 'Gaz' },
            ],
          };
        }
        if (acidId === 'h2so4_conc') {
          const saltFormula =
            val === 2
              ? `${metalDef.symbol}SO₄`
              : val === 1
                ? `${metalDef.symbol}₂SO₄`
                : `${metalDef.symbol}₂(SO₄)${toSubscript(val)}`;
          const saltName = `${metalDef.name} sulfat`;
          return {
            id: `acid_h2so4_${metalDef.symbol}`,
            reagentIds,
            title: `${metalDef.name} va sulfat kislota reaksiyasi`,
            formula: `${metalDef.symbol} + H₂SO₄ → ${saltFormula} + SO₂↑ / H₂↑`,
            reactionType: 'Oksidlanish-qaytarilish va tuz hosil bo‘lishi',
            safetyLevel: 'hazard_blocked',
            safetyNote: 'Konsentrlangan sulfat kislota bilan metall reaksiyasi xavfsiz qalqon ostida ko‘rsatilmoqda.',
            resultColor: '#DBEAFE',
            hasBubbles: true,
            bubbleGas: 'SO₂↑ / H₂↑',
            hasPrecipitate: false,
            deltaTemp: 34,
            resultingPh: 2.0,
            exothermicLabel: 'Ekzotermik (+34 °C)',
            observation: `${metalDef.name} sulfat kislota bilan ta’sirlashib ${saltName} (${saltFormula}) va gaz hosil qildi!`,
            products: [
              { formula: saltFormula, name: saltName, stateLabel: 'Eritma' },
              { formula: 'SO₂↑ / H₂↑', name: 'Gaz mahsuloti', stateLabel: 'Gaz' },
            ],
          };
        }
        const saltFormula =
          val === 1 ? `CH₃COO${metalDef.symbol}` : `(CH₃COO)${toSubscript(val)}${metalDef.symbol}`;
        const saltName = `${metalDef.name} atsetat`;
        return {
          id: `acid_vinegar_${metalDef.symbol}`,
          reagentIds,
          title: `${metalDef.name} va sirka kislotasi reaksiyasi`,
          formula: `${metalDef.symbol} + CH₃COOH → ${saltFormula} + H₂↑`,
          reactionType: 'O‘rin olish reaksiyasi',
          safetyLevel: 'safe',
          safetyNote: 'Metall kuchsiz sirka kislotasi bilan sekin reaksiyaga kirishib vodorod ajratadi.',
          resultColor: '#FEF9C3',
          hasBubbles: true,
          bubbleGas: 'H₂↑',
          hasPrecipitate: false,
          deltaTemp: 4.0,
          resultingPh: 4.8,
          exothermicLabel: 'Kuchsiz ekzotermik (+4 °C)',
          observation: `${metalDef.name} sirka kislotasi bilan ta’sirlashib ${saltName} (${saltFormula}) va H₂↑ hosil qildi.`,
          products: [
            { formula: saltFormula, name: saltName, stateLabel: 'Eritma' },
            { formula: 'H₂↑', name: 'Vodorod gazi', stateLabel: 'Gaz' },
          ],
        };
      }
      // Noble / unreactive metals like Cu, Ag, Au, Pt with HCl/vinegar
      return {
        id: `noble_acid_${metalDef.symbol}_${acidId}`,
        reagentIds,
        title: `${metalDef.name} va kislota (reaksiya bormaydi)`,
        formula: `${metalDef.symbol} + ${acidId === 'hcl' ? 'HCl' : 'CH₃COOH'} → Reaksiya bormaydi`,
        reactionType: 'Passiv / Nodir metall',
        safetyLevel: 'safe',
        safetyNote: `${metalDef.name} aktivlik qatorida vodoroddan keyin turadi, shuning uchun vodorodni siqib chiqara olmaydi.`,
        resultColor: '#F0F9FF',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: metalDef.color,
        precipitateName: metalDef.symbol,
        deltaTemp: 0,
        resultingPh: acidId === 'hcl' ? 1.2 : 3.0,
        exothermicLabel: 'O‘zgarishsiz',
        observation: `${metalDef.name} (${metalDef.symbol}) aktivlik qatorida vodoroddan keyin joylashgani sababli kislotada erimadi va yangi modda hosil bo‘lmadi.`,
        products: [
          { formula: metalDef.symbol, name: `${metalDef.name} (o‘zgarmagan)`, stateLabel: 'Qattiq metall' },
        ],
      };
    }
  }

  // 4. AgNO₃ with Halides (Cl, Br, I or catalog compounds containing Cl/Br/I)
  if (hasAgNO3 && nonWaterItems.length === 2) {
    const other = nonWaterItems.find((item) => item.id !== 'agno3');
    if (other) {
      const pDef = getPeriodicDefById(other.id);
      const compParts = getCompoundPartsById(other.id);
      const halMatch =
        (pDef && ['Cl', 'Br', 'I'].includes(pDef.symbol) ? pDef.symbol : null) ||
        (compParts && compParts.anion.formula.startsWith('Cl')
          ? 'Cl'
          : compParts && compParts.anion.formula.startsWith('Br')
            ? 'Br'
            : compParts && compParts.anion.formula.startsWith('I')
              ? 'I'
              : null);
      if (halMatch) {
        const agPrecColor =
          halMatch === 'Cl' ? '#F8FAFC' : halMatch === 'Br' ? '#FEF9C3' : '#FDE047';
        const agName =
          halMatch === 'Cl'
            ? 'Kumush xlorid (oq cho‘kma)'
            : halMatch === 'Br'
              ? 'Kumush bromid (och sariq cho‘kma)'
              : 'Kumush yodid (sariq cho‘kma)';
        return {
          id: `agno3_halide_${other.id}`,
          reagentIds,
          title: `Kumush nitrat va ${getCleanDisplayName(other.reagent)} reaksiyasi`,
          formula: `AgNO₃ + ${other.reagent.formula} → Ag${halMatch}↓ + NO₃⁻`,
          reactionType: 'Ion almashinish (Sifat reaksiyasi)',
          safetyLevel: 'caution',
          safetyNote: `Kumush galogenid (Ag${halMatch}↓) erimaydigan cho‘kma hosil qildi.`,
          resultColor: '#F1F5F9',
          hasBubbles: false,
          hasPrecipitate: true,
          precipitateColor: agPrecColor,
          precipitateName: `Ag${halMatch}↓`,
          deltaTemp: 1.2,
          resultingPh: 6.4,
          exothermicLabel: 'Cho‘kma hosil bo‘ldi',
          observation: `Kolba tubida erimaydigan Ag${halMatch}↓ (${agName}) cho‘kmasi hosil bo‘ldi!`,
          products: [
            { formula: `Ag${halMatch}↓`, name: agName, stateLabel: 'Cho‘kma' },
          ],
        };
      }
    }
  }

  // 5. CuSO₄ + Active Periodic Metals (Mg, Al, Ca, etc.)
  if (hasCuSO4 && nonWaterItems.length === 2) {
    const other = nonWaterItems.find((item) => item.id !== 'copper_sulfate');
    const metalDef = other ? getPeriodicDefById(other.id) : null;
    if (metalDef && ACTIVE_ACID_REACTING_METALS.has(metalDef.symbol)) {
      const val = ELEMENT_VALENCE_MAP[metalDef.symbol] ?? 2;
      const saltFormula =
        val === 2
          ? `${metalDef.symbol}SO₄`
          : val === 1
            ? `${metalDef.symbol}₂SO₄`
            : `${metalDef.symbol}₂(SO₄)${toSubscript(val)}`;
      return {
        id: `cuso4_metal_${metalDef.symbol}`,
        reagentIds,
        title: `${metalDef.name}ning mis(II) sulfatdan misni siqib chiqarishi`,
        formula: `${metalDef.symbol} + CuSO₄ → ${saltFormula} + Cu↓`,
        reactionType: 'O‘rin olish reaksiyasi',
        safetyLevel: 'safe',
        safetyNote: `${metalDef.name} misdan faolroq bo‘lgani uchun uni tuzidan siqib chiqaradi.`,
        resultColor: '#E0F2FE',
        hasBubbles: false,
        hasPrecipitate: true,
        precipitateColor: '#B45309',
        precipitateName: 'Qizg‘ish mis (Cu↓)',
        deltaTemp: 8.0,
        resultingPh: 5.5,
        exothermicLabel: 'Ekzotermik (+8 °C)',
        observation: `${metalDef.name} eritmadan qizg‘ish mis (Cu↓) cho‘kmasini siqib chiqardi va ${metalDef.name} sulfat (${saltFormula}) hosil bo‘ldi!`,
        products: [
          { formula: saltFormula, name: `${metalDef.name} sulfat`, stateLabel: 'Eritma' },
          { formula: 'Cu↓', name: 'Sof mis metali', stateLabel: 'Qizg‘ish cho‘kma' },
        ],
      };
    }
  }

  // 6. Two 1,000,000-Catalog Compounds -> Ion Exchange (AX + BY -> AY + BX)
  if (nonWaterItems.length === 2) {
    const partsA = getCompoundPartsById(nonWaterItems[0].id);
    const partsB = getCompoundPartsById(nonWaterItems[1].id);
    if (partsA && partsB && partsA.cation.symbol !== partsB.cation.symbol && partsA.anion.formula !== partsB.anion.formula) {
      const prod1Formula = `${partsA.cation.symbol}${partsB.anion.formula}`;
      const prod2Formula = `${partsB.cation.symbol}${partsA.anion.formula}`;
      const prod1Name = `${partsA.cation.name} ${partsB.anion.name}`;
      const prod2Name = `${partsB.cation.name} ${partsA.anion.name}`;
      return {
        id: `ion_exchange_${nonWaterItems[0].id}_${nonWaterItems[1].id}`,
        reagentIds,
        title: `Ion almashinish: ${prod1Name} va ${prod2Name}`,
        formula: `${nonWaterItems[0].reagent.formula} + ${nonWaterItems[1].reagent.formula} → ${prod1Formula} + ${prod2Formula}`,
        reactionType: 'Ikki tomonlama almashinish reaksiyasi',
        safetyLevel: 'safe',
        safetyNote: 'Kation va anionlar o‘zaro almashinib ikki yangi birikma hosil qildi.',
        resultColor: partsB.anion.color === '#F8FAFC' ? nonWaterItems[0].reagent.liquidColor : partsB.anion.color,
        hasBubbles: false,
        hasPrecipitate: partsB.anion.state === 'Qattiq' || partsA.anion.state === 'Qattiq',
        precipitateColor: partsA.anion.color,
        precipitateName: prod1Formula,
        deltaTemp: 1.8,
        resultingPh: Number(((partsA.anion.ph + partsB.anion.ph) / 2).toFixed(1)),
        exothermicLabel: 'Ion almashinish (+1.8 °C)',
        observation: `Moddalar o‘zaro ion almashinib ${prod1Name} (${prod1Formula}) va ${prod2Name} (${prod2Formula}) moddalarini hosil qildi!`,
        products: [
          { formula: prod1Formula, name: prod1Name, stateLabel: partsB.anion.state },
          { formula: prod2Formula, name: prod2Name, stateLabel: partsA.anion.state },
        ],
      };
    }
  }

  // 7. Water + Any Substance (Hydration / Aqueous Solution / Hydroxide Formation)
  const catalogReagents = nonWaterItems.map((item) => item.reagent);
  if (catalogReagents.length === 0) return null;
  const primary = catalogReagents[0];

  if (hasWater && catalogReagents.length === 1) {
    // Alkali metals (Li, Na, K, Rb, Cs, Fr) + Water
    if (ALKALI_METALS.has(primary.formula)) {
      return {
        id: `cat_alkali_${primary.id}`,
        reagentIds,
        title: `${getCleanDisplayName(primary)}ning suv bilan reaksiyasi`,
        formula: `2${primary.formula} + 2H₂O → 2${primary.formula}OH + H₂↑ + Q`,
        reactionType: 'Ekzotermik siqib chiqarish',
        safetyLevel: 'hazard_blocked',
        safetyNote: 'Ishqoriy metall suv bilan shiddatli reaksiyaga kirishib ishqor va vodorod ajratadi.',
        resultColor: '#DBEAFE',
        hasBubbles: true,
        bubbleGas: 'H₂↑',
        hasPrecipitate: false,
        deltaTemp: 48.0,
        resultingPh: 13.4,
        exothermicLabel: 'Kuchli ekzotermik (+48 °C)',
        observation: `${primary.formula} suv bilan reaksiyaga kirishib ishqor (${primary.formula}OH) va vodorod (H₂↑) gazini hosil qildi!`,
        products: [
          { formula: `${primary.formula}OH`, name: `${getCleanDisplayName(primary)} gidroksid`, stateLabel: 'Ishqoriy eritma' },
          { formula: 'H₂↑', name: 'Vodorod gazi', stateLabel: 'Gaz' },
        ],
      };
    }

    // Alkaline-earth metals (Ca, Sr, Ba, Ra) + Water
    if (ALKALINE_EARTH_METALS.has(primary.formula)) {
      return {
        id: `cat_alkearth_${primary.id}`,
        reagentIds,
        title: `${getCleanDisplayName(primary)} va suv reaksiyasi`,
        formula: `${primary.formula} + 2H₂O → ${primary.formula}(OH)₂ + H₂↑`,
        reactionType: 'O‘rin olish reaksiyasi',
        safetyLevel: 'caution',
        safetyNote: `${primary.formula} suvdan vodorodni siqib chiqarib gidroksid hosil qiladi.`,
        resultColor: '#E0F2FE',
        hasBubbles: true,
        bubbleGas: 'H₂↑',
        hasPrecipitate: false,
        deltaTemp: 24.0,
        resultingPh: 12.2,
        exothermicLabel: 'Ekzotermik (+24 °C)',
        observation: `${getCleanDisplayName(primary)} suvda erib ${primary.formula}(OH)₂ gidroksidi va H₂↑ gazini hosil qildi!`,
        products: [
          { formula: `${primary.formula}(OH)₂`, name: `${getCleanDisplayName(primary)} gidroksid`, stateLabel: 'Ishqoriy eritma' },
          { formula: 'H₂↑', name: 'Vodorod gazi', stateLabel: 'Gaz' },
        ],
      };
    }

    const cleanName = getCleanDisplayName(primary);
    const isInertOrInsolubleMetal = primary.state === 'Metall';
    return {
      id: `cat_water_${primary.id}`,
      reagentIds,
      title: isInertOrInsolubleMetal
        ? `${cleanName} suvda erimadi (suspenziya / cho‘kma)`
        : `${cleanName}ning suvli eritmasi`,
      formula: isInertOrInsolubleMetal
        ? `${primary.formula} + H₂O → ${primary.formula}↓ + H₂O (reaksiya yo‘q)`
        : `${primary.formula} + H₂O → ${primary.formula} (aq)`,
      reactionType: isInertOrInsolubleMetal ? 'Erimaydigan metall' : 'Erish / Gidratlanish',
      safetyLevel: 'safe',
      safetyNote: isInertOrInsolubleMetal
        ? `${cleanName} oddiy sharoitda suv bilan reaksiyaga kirishmaydi va kolba tubida qoladi.`
        : `${cleanName} suvli muhitda bir tekis taqsimlanib suvli eritma (aq) hosil qildi.`,
      resultColor: primary.liquidColor === '#FFFFFF' ? '#E0F2FE' : primary.liquidColor,
      hasBubbles: primary.state === 'Gaz',
      bubbleGas: primary.state === 'Gaz' ? `${primary.formula}↑` : undefined,
      hasPrecipitate: primary.state === 'Metall' || primary.state === 'Qattiq',
      precipitateColor: primary.liquidColor,
      precipitateName: primary.formula,
      deltaTemp: 0,
      resultingPh: primary.ph,
      exothermicLabel: 'Harorat barqaror',
      observation: isInertOrInsolubleMetal
        ? `${cleanName} suvda erimadi va tubida qattiq holda qoldi.`
        : `${cleanName} suv bilan birikib ${primary.formula} (aq) suvli eritmasini hosil qildi.`,
      products: [
        isInertOrInsolubleMetal
          ? { formula: `${primary.formula}↓ + H₂O`, name: `${cleanName} (suvda erimagan)`, stateLabel: 'Suv va qattiq modda' }
          : { formula: `${primary.formula} (aq)`, name: `${cleanName} suvli eritmasi`, stateLabel: 'Eritma' },
      ],
    };
  }

  // 8. General Multi-Component Mixture / Composite Fallback (3+ components or remaining pairs)
  const formulas = resolvedList.map((item) => item.reagent.formula).join(' + ');
  const cleanNames = resolvedList.map((item) => getCleanDisplayName(item.reagent)).join(' + ');
  const avgPh = Number(
    (
      resolvedList.reduce((acc, item) => acc + item.reagent.ph, 0) / resolvedList.length
    ).toFixed(1),
  );
  const compositeFormula = resolvedList.map((item) => item.reagent.formula).join('·');

  return {
    id: `cat_mix_${reagentIds.join('_')}`,
    reagentIds,
    title: `Murakkab aralashma: ${cleanNames}`,
    formula: `${formulas} → ${compositeFormula} (Aralashma)`,
    reactionType: 'Ko‘p komponentli fizik-kimyoviy tizim',
    safetyLevel: 'safe',
    safetyNote: 'Tanlangan moddalar o‘zaro keskin kimyoviy reaksiyasiz bir tizimga birlashdi.',
    resultColor: primary.liquidColor,
    hasBubbles: catalogReagents.some((r) => r.state === 'Gaz'),
    bubbleGas: catalogReagents
      .filter((r) => r.state === 'Gaz')
      .map((r) => `${r.formula}↑`)
      .join(' + ') || undefined,
    hasPrecipitate: catalogReagents.some((r) => r.state === 'Metall' || r.state === 'Qattiq'),
    precipitateColor: primary.liquidColor,
    precipitateName: primary.formula,
    deltaTemp: 0,
    resultingPh: avgPh,
    exothermicLabel: 'Neytral issiqlik',
    observation: `${cleanNames} birgalikda aralashtirilib ${compositeFormula} tarkibli aralashma (pH ${avgPh}) hosil qilindi.`,
    products: resolvedList.map((item) => ({
      formula: item.reagent.formula,
      name: getCleanDisplayName(item.reagent),
      stateLabel: item.reagent.state,
    })),
  };
}

export function getReactionProducts(outcome: ReactionOutcome): ReactionProduct[] {
  if (outcome.products && outcome.products.length > 0) {
    return outcome.products;
  }
  const derived: ReactionProduct[] = [];
  if (outcome.precipitateName) {
    derived.push({
      formula: outcome.precipitateName,
      name: `${outcome.precipitateName} cho‘kmasi / qattiq modda`,
      stateLabel: 'Qattiq / Cho‘kma',
    });
  }
  if (outcome.bubbleGas) {
    derived.push({
      formula: outcome.bubbleGas,
      name: `${outcome.bubbleGas.replace(/[↑↓]/g, '')} gazi`,
      stateLabel: 'Gaz',
    });
  }
  if (derived.length === 0) {
    const arrowParts = outcome.formula.split('→');
    const rightSide = (arrowParts.length > 1 ? arrowParts[1] : outcome.title).trim();
    derived.push({
      formula: rightSide,
      name: outcome.title,
      stateLabel: outcome.reactionType,
    });
  }
  return derived;
}

