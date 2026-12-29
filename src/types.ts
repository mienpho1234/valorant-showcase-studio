export type ThemeId = 'game' | 'raze' | 'fade';

export interface WeaponDef {
  key: string;
  label: string;
  viLabel: string;
  category: 'sidearms' | 'smgs' | 'shotguns' | 'rifles' | 'snipers' | 'heavy' | 'melee';
}

export interface SkinChroma {
  uuid: string;
  displayName: string;
  swatch?: string | null;
  imageUrl: string;
}

export interface SkinItem {
  uuid: string;
  displayName: string;
  weaponKey: string;
  weaponName: string;
  imageUrl: string;
  tierUuid?: string | null;
  tierColor?: string;
  tierIcon?: string | null;
  chromas: SkinChroma[];
  isDefault: boolean;
}

export interface PlayerCardItem {
  uuid: string;
  displayName: string;
  largeArt: string;
  wideArt: string;
  displayIcon: string;
}

export interface SprayItem {
  uuid: string;
  displayName: string;
  imageUrl: string;
}

export interface ValorantCatalog {
  skins: SkinItem[];
  skinsByWeapon: Record<string, SkinItem[]>;
  defaultWeaponIcons: Record<string, string>;
  playerCards: PlayerCardItem[];
  sprays: SprayItem[];
  agents: {
    raze: string;
    fade: string;
  };
}

export interface SlotAssignment {
  skinUuid: string;
  skinName: string;
  weaponKey: string;
  weaponName: string;
  imageUrl: string;
  chromaUuid?: string;
  tierColor?: string;
  tierIcon?: string | null;
  highlighted: boolean;
  /** Optional per-skin scale override in extra rows (percentage, e.g. 100) */
  scale?: number;
  /** Optional per-skin rotation override in extra rows (degrees, e.g. 30) */
  rotation?: number;
}

export interface ExtraSection {
  id: string;
  weaponKey: string;
  title: string;
  slots: (SlotAssignment | null)[];
  /** Section-wide skin scale (percentage, default 100) */
  itemScale: number;
  /** Section-wide skin rotation in degrees (0 = horizontal, 30 = tilted, 90 = vertical) */
  rotation: number;
  /** Compact row height in px (default 104) */
  rowHeight: number;
  /** Whether the user manually customized rotation (stops auto-30deg override) */
  customRotation?: boolean;
}

export interface ShopConfig {
  theme: ThemeId;
  shopName: string;
  tagline: string;
  statusTitle: string;
  price: string;
  originalPrice: string;
  msCode: string;
  region: string;
  summaryText: string;
  autoSummary: boolean;
  btpCount: number;
  qrImageUrl: string;
  customCharacterUrl: string;
  emptySlotMode: 'random' | 'silhouette';
  showBannerPanel: boolean;
  showTopStats: boolean;
  vp: string;
  rp: string;
  kc: string;
  level: string;
  accountName: string;
}

export interface ProjectState {
  config: ShopConfig;
  slots: Record<string, SlotAssignment | null>;
  extraSections: ExtraSection[];
  playerCard: { uuid: string; displayName: string; imageUrl: string } | null;
  expressions: ({ uuid: string; displayName: string; imageUrl: string } | null)[];
}

export type DragPayload =
  | { type: 'skin'; skin: SkinItem }
  | { type: 'card'; card: PlayerCardItem }
  | { type: 'spray'; spray: SprayItem }
  | { type: 'slot-move'; fromSlotId: string; assignment: SlotAssignment }
  | {
      type: 'extra-move';
      sectionId: string;
      slotIndex: number;
      assignment: SlotAssignment;
    };

export const WEAPON_DEFS: WeaponDef[] = [
  // Sidearms
  { key: 'classic', label: 'CLASSIC', viLabel: 'CLASSIC', category: 'sidearms' },
  { key: 'shorty', label: 'SHORTY', viLabel: 'SHORTY', category: 'sidearms' },
  { key: 'frenzy', label: 'FRENZY', viLabel: 'FRENZY', category: 'sidearms' },
  { key: 'ghost', label: 'GHOST', viLabel: 'GHOST', category: 'sidearms' },
  { key: 'bandit', label: 'BANDIT', viLabel: 'BANDIT', category: 'sidearms' },
  { key: 'sheriff', label: 'SHERIFF', viLabel: 'SHERIFF', category: 'sidearms' },
  // SMGs
  { key: 'stinger', label: 'STINGER', viLabel: 'STINGER', category: 'smgs' },
  { key: 'spectre', label: 'SPECTRE', viLabel: 'SPECTRE', category: 'smgs' },
  // Shotguns
  { key: 'bucky', label: 'BUCKY', viLabel: 'BUCKY', category: 'shotguns' },
  { key: 'judge', label: 'JUDGE', viLabel: 'JUDGE', category: 'shotguns' },
  // Melee
  { key: 'melee', label: 'MELEE', viLabel: 'CẬN CHIẾN', category: 'melee' },
  // Rifles
  { key: 'bulldog', label: 'BULLDOG', viLabel: 'BULLDOG', category: 'rifles' },
  { key: 'guardian', label: 'GUARDIAN', viLabel: 'GUARDIAN', category: 'rifles' },
  { key: 'phantom', label: 'PHANTOM', viLabel: 'PHANTOM', category: 'rifles' },
  { key: 'vandal', label: 'VANDAL', viLabel: 'VANDAL', category: 'rifles' },
  // Snipers
  { key: 'marshal', label: 'MARSHAL', viLabel: 'MARSHAL', category: 'snipers' },
  { key: 'outlaw', label: 'OUTLAW', viLabel: 'OUTLAW', category: 'snipers' },
  { key: 'operator', label: 'OPERATOR', viLabel: 'OPERATOR', category: 'snipers' },
  // Machine Guns
  { key: 'ares', label: 'ARES', viLabel: 'ARES', category: 'heavy' },
  { key: 'odin', label: 'ODIN', viLabel: 'ODIN', category: 'heavy' },
];

export const DEFAULT_CONFIG: ShopConfig = {
  theme: 'game',
  shopName: 'FatStore',
  tagline: 'Hỗ trợ thu mua acc',
  statusTitle: 'ACC DEAD MAIL',
  price: '650.000',
  originalPrice: '1.250.000',
  msCode: '508',
  region: 'VNM',
  summaryText: '0 SÚNG - 0 DAO',
  autoSummary: true,
  btpCount: 0,
  qrImageUrl: '/zalo-qr.png',
  customCharacterUrl: '',
  emptySlotMode: 'random',
  showBannerPanel: true,
  showTopStats: true,
  vp: '119',
  rp: '50',
  kc: '7.448',
  level: '124',
  accountName: 'FatStore#VNM',
};

export function createInitialState(): ProjectState {
  const slots: Record<string, SlotAssignment | null> = {};
  for (const w of WEAPON_DEFS) {
    slots[w.key] = null;
  }
  return {
    config: { ...DEFAULT_CONFIG },
    slots,
    extraSections: [],
    playerCard: null,
    expressions: [null, null, null, null, null],
  };
}
