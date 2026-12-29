import {
  AgentThemeOption,
  PlayerCardItem,
  SkinChroma,
  SkinItem,
  SprayItem,
  ValorantCatalog,
  WEAPON_DEFS,
} from '../types';

const API_BASE = 'https://valorant-api.com/v1';

interface ApiTier {
  uuid: string;
  highlightColor?: string;
  displayIcon?: string | null;
}

interface ApiChroma {
  uuid: string;
  displayName: string;
  displayIcon?: string | null;
  fullRender?: string | null;
  swatch?: string | null;
}

interface ApiSkin {
  uuid: string;
  displayName: string;
  contentTierUuid?: string | null;
  displayIcon?: string | null;
  chromas?: ApiChroma[];
}

interface ApiWeapon {
  uuid: string;
  displayName: string;
  displayIcon?: string | null;
  skins?: ApiSkin[];
}

interface ApiPlayerCard {
  uuid: string;
  displayName: string;
  largeArt?: string | null;
  wideArt?: string | null;
  displayIcon?: string | null;
}

interface ApiSpray {
  uuid: string;
  displayName: string;
  fullTransparentIcon?: string | null;
  fullIcon?: string | null;
  displayIcon?: string | null;
}

interface ApiAgent {
  uuid: string;
  displayName: string;
  isPlayableCharacter?: boolean;
  displayIcon?: string | null;
  fullPortraitV2?: string | null;
  fullPortrait?: string | null;
  backgroundGradientColors?: string[];
}

// Hand-tuned signature color palettes for popular agents so every frame looks sharp & balanced
const AGENT_COLOR_OVERRIDES: Record<
  string,
  { primary: string; secondary: string; bgTint: string }
> = {
  raze: { primary: '#ff6a1a', secondary: '#ff2e4c', bgTint: '#1a0e0a' },
  fade: { primary: '#ff2255', secondary: '#d91c5c', bgTint: '#160710' },
  jett: { primary: '#38bdf8', secondary: '#60a5fa', bgTint: '#091522' },
  reyna: { primary: '#c026d3', secondary: '#9333ea', bgTint: '#190a1f' },
  omen: { primary: '#6366f1', secondary: '#818cf8', bgTint: '#0d0f22' },
  viper: { primary: '#10b981', secondary: '#22c55e', bgTint: '#071913' },
  sage: { primary: '#2dd4bf', secondary: '#14b8a6', bgTint: '#081a1b' },
  clove: { primary: '#ec4899', secondary: '#a855f7', bgTint: '#1a0a1a' },
  iso: { primary: '#8b5cf6', secondary: '#6366f1', bgTint: '#120c24' },
  chamber: { primary: '#f59e0b', secondary: '#eab308', bgTint: '#1a1508' },
  neon: { primary: '#06b6d4', secondary: '#3b82f6', bgTint: '#071624' },
  phoenix: { primary: '#f97316', secondary: '#ef4444', bgTint: '#1c0f0a' },
  yoru: { primary: '#3b82f6', secondary: '#6366f1', bgTint: '#091026' },
  killjoy: { primary: '#facc15', secondary: '#f59e0b', bgTint: '#1a1708' },
  cypher: { primary: '#94a3b8', secondary: '#38bdf8', bgTint: '#10141c' },
  sova: { primary: '#38bdf8', secondary: '#2563eb', bgTint: '#0a1424' },
  skye: { primary: '#4ade80', secondary: '#10b981', bgTint: '#091a10' },
  gekko: { primary: '#a3e635', secondary: '#22c55e', bgTint: '#111a09' },
  astra: { primary: '#a855f7', secondary: '#eab308', bgTint: '#160d24' },
  breach: { primary: '#ea580c', secondary: '#d97706', bgTint: '#1c1009' },
  brimstone: { primary: '#f97316', secondary: '#dc2626', bgTint: '#1a0e0a' },
  kayo: { primary: '#60a5fa', secondary: '#8b5cf6', bgTint: '#0c1222' },
  harbor: { primary: '#0ea5e9', secondary: '#14b8a6', bgTint: '#081820' },
  deadlock: { primary: '#94a3b8', secondary: '#60a5fa', bgTint: '#10141d' },
  vyse: { primary: '#a855f7', secondary: '#ec4899', bgTint: '#160b20' },
  tejo: { primary: '#f59e0b', secondary: '#ef4444', bgTint: '#1b1109' },
  waylay: { primary: '#38bdf8', secondary: '#f472b6', bgTint: '#0f1322' },
};

function normalizeWeaponKey(name: string): string {
  const clean = name.trim().toLowerCase();
  if (clean.includes('melee') || clean.includes('cận chiến')) return 'melee';
  return clean.replace(/[^a-z0-9]/g, '');
}

function normalizeAgentKey(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function formatHex(raw?: string, fallback = '#7c5cff'): string {
  if (!raw) return fallback;
  const hex = raw.replace('#', '');
  if (hex.length >= 6) return `#${hex.slice(0, 6)}`;
  return fallback;
}

let cachedCatalogPromise: Promise<ValorantCatalog> | null = null;

export function fetchValorantCatalog(): Promise<ValorantCatalog> {
  if (cachedCatalogPromise) return cachedCatalogPromise;

  cachedCatalogPromise = (async () => {
    const [weaponsRes, tiersRes, cardsRes, spraysRes, agentsRes] = await Promise.all([
      fetch(`${API_BASE}/weapons`),
      fetch(`${API_BASE}/contenttiers`),
      fetch(`${API_BASE}/playercards`),
      fetch(`${API_BASE}/sprays`),
      fetch(`${API_BASE}/agents?isPlayableCharacter=true`),
    ]);

    if (!weaponsRes.ok) {
      throw new Error(`Không thể tải dữ liệu vũ khí (${weaponsRes.status})`);
    }

    const [weaponsJson, tiersJson, cardsJson, spraysJson, agentsJson] = await Promise.all([
      weaponsRes.json(),
      tiersRes.ok ? tiersRes.json() : { data: [] },
      cardsRes.ok ? cardsRes.json() : { data: [] },
      spraysRes.ok ? spraysRes.json() : { data: [] },
      agentsRes.ok ? agentsRes.json() : { data: [] },
    ]);

    const tierMap = new Map<string, { color?: string; icon?: string | null }>();
    for (const tier of (tiersJson.data || []) as ApiTier[]) {
      tierMap.set(tier.uuid, {
        color: formatHex(tier.highlightColor),
        icon: tier.displayIcon || null,
      });
    }

    const skins: SkinItem[] = [];
    const skinsByWeapon: Record<string, SkinItem[]> = {};
    const defaultWeaponIcons: Record<string, string> = {};

    for (const def of WEAPON_DEFS) {
      skinsByWeapon[def.key] = [];
    }

    for (const weapon of (weaponsJson.data || []) as ApiWeapon[]) {
      const wKey = normalizeWeaponKey(weapon.displayName);
      if (weapon.displayIcon) {
        defaultWeaponIcons[wKey] = weapon.displayIcon;
      }
      if (!skinsByWeapon[wKey]) {
        skinsByWeapon[wKey] = [];
      }

      for (const skin of weapon.skins || []) {
        const lowerName = skin.displayName.toLowerCase();
        if (lowerName.includes('random favorite')) continue;

        const isDefault =
          lowerName.startsWith('standard ') ||
          lowerName === weapon.displayName.toLowerCase() ||
          lowerName === 'melee';

        const chromas: SkinChroma[] = [];
        for (const ch of skin.chromas || []) {
          const img = ch.fullRender || ch.displayIcon || skin.displayIcon;
          if (!img) continue;
          chromas.push({
            uuid: ch.uuid,
            displayName: ch.displayName,
            swatch: ch.swatch || null,
            imageUrl: img,
          });
        }

        const primaryImg =
          chromas[0]?.imageUrl || skin.displayIcon || weapon.displayIcon || '';
        if (!primaryImg) continue;

        const tier = skin.contentTierUuid ? tierMap.get(skin.contentTierUuid) : undefined;

        const item: SkinItem = {
          uuid: skin.uuid,
          displayName: skin.displayName,
          weaponKey: wKey,
          weaponName: wKey === 'melee' ? 'CẬN CHIẾN' : weapon.displayName.toUpperCase(),
          imageUrl: primaryImg,
          tierUuid: skin.contentTierUuid || null,
          tierColor: tier?.color,
          tierIcon: tier?.icon || null,
          chromas,
          isDefault,
        };

        skins.push(item);
        skinsByWeapon[wKey].push(item);
      }

      skinsByWeapon[wKey].sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? 1 : -1;
        return a.displayName.localeCompare(b.displayName);
      });
    }

    skins.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? 1 : -1;
      return a.displayName.localeCompare(b.displayName);
    });

    const playerCards: PlayerCardItem[] = ((cardsJson.data || []) as ApiPlayerCard[])
      .filter((c) => c.largeArt || c.displayIcon)
      .map((c) => ({
        uuid: c.uuid,
        displayName: c.displayName,
        largeArt: c.largeArt || c.displayIcon || '',
        wideArt: c.wideArt || c.displayIcon || '',
        displayIcon: c.displayIcon || c.largeArt || '',
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    const sprays: SprayItem[] = ((spraysJson.data || []) as ApiSpray[])
      .filter((s) => s.fullTransparentIcon || s.displayIcon)
      .map((s) => ({
        uuid: s.uuid,
        displayName: s.displayName,
        imageUrl: s.fullTransparentIcon || s.fullIcon || s.displayIcon || '',
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    let razeArt = '';
    let fadeArt = '';
    const agentList: AgentThemeOption[] = [];

    for (const agent of (agentsJson.data || []) as ApiAgent[]) {
      const portrait = agent.fullPortraitV2 || agent.fullPortrait || '';
      if (!portrait) continue;
      const key = normalizeAgentKey(agent.displayName);
      if (key === 'raze') razeArt = portrait;
      if (key === 'fade') fadeArt = portrait;

      const override = AGENT_COLOR_OVERRIDES[key];
      const grad = agent.backgroundGradientColors || [];
      const primaryColor = override?.primary || formatHex(grad[0], '#7c5cff');
      const secondaryColor = override?.secondary || formatHex(grad[1], primaryColor);
      const bgTint = override?.bgTint || '#111320';

      agentList.push({
        uuid: agent.uuid,
        key,
        displayName: agent.displayName,
        displayIcon: agent.displayIcon || portrait,
        fullPortrait: portrait,
        primaryColor,
        secondaryColor,
        bgTint,
      });
    }

    // Put Raze & Fade first, then alphabetical
    agentList.sort((a, b) => {
      if (a.key === 'raze') return -1;
      if (b.key === 'raze') return 1;
      if (a.key === 'fade') return -1;
      if (b.key === 'fade') return 1;
      return a.displayName.localeCompare(b.displayName);
    });

    return {
      skins,
      skinsByWeapon,
      defaultWeaponIcons,
      playerCards,
      sprays,
      agents: {
        raze: razeArt,
        fade: fadeArt,
      },
      agentList,
    };
  })().catch((err) => {
    cachedCatalogPromise = null;
    throw err;
  });

  return cachedCatalogPromise;
}
