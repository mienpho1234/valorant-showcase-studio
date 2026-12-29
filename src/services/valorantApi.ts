import {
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
  fullPortraitV2?: string | null;
  fullPortrait?: string | null;
}

function normalizeWeaponKey(name: string): string {
  const clean = name.trim().toLowerCase();
  if (clean.includes('melee') || clean.includes('cận chiến')) return 'melee';
  return clean.replace(/[^a-z0-9]/g, '');
}

function formatTierHex(raw?: string): string | undefined {
  if (!raw) return undefined;
  const hex = raw.replace('#', '');
  if (hex.length === 8) {
    return `#${hex.slice(0, 6)}`;
  }
  if (hex.length === 6) {
    return `#${hex}`;
  }
  return undefined;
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
        color: formatTierHex(tier.highlightColor),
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
        // Skip "Random Favorite Skin" meta entry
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

      // Sort skins alphabetically, with standard skins at the end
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
    for (const agent of (agentsJson.data || []) as ApiAgent[]) {
      const name = agent.displayName.toLowerCase();
      if (name === 'raze') {
        razeArt = agent.fullPortraitV2 || agent.fullPortrait || '';
      } else if (name === 'fade') {
        fadeArt = agent.fullPortraitV2 || agent.fullPortrait || '';
      }
    }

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
    };
  })().catch((err) => {
    cachedCatalogPromise = null;
    throw err;
  });

  return cachedCatalogPromise;
}
