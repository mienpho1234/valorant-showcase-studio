import React, { useMemo, useState } from 'react';
import { Search, Sparkles, Image as ImageIcon, Smile, Loader2, RefreshCw } from 'lucide-react';
import {
  DragPayload,
  PlayerCardItem,
  SkinItem,
  SprayItem,
  ValorantCatalog,
  WEAPON_DEFS,
} from '../types';

interface LeftLibraryProps {
  catalog: ValorantCatalog | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  activeWeaponTab: string;
  onChangeWeaponTab: (tab: string) => void;
  onQuickAssignSkin: (skin: SkinItem) => void;
  onQuickAssignCard: (card: PlayerCardItem) => void;
  onQuickAssignSpray: (spray: SprayItem) => void;
  onTouchStartItem: (
    e: React.TouchEvent,
    payload: DragPayload,
    label: string,
    imageUrl: string
  ) => void;
  wasJustDragged: () => boolean;
}

type LibraryMode = 'skins' | 'cards' | 'sprays';

const WEAPON_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'vandal', label: 'Vandal' },
  { key: 'phantom', label: 'Phantom' },
  { key: 'melee', label: 'Dao / Melee' },
  { key: 'operator', label: 'Operator' },
  { key: 'sheriff', label: 'Sheriff' },
  { key: 'ghost', label: 'Ghost' },
  { key: 'classic', label: 'Classic' },
  { key: 'spectre', label: 'Spectre' },
  { key: 'marshal', label: 'Marshal' },
  { key: 'outlaw', label: 'Outlaw' },
  { key: 'guardian', label: 'Guardian' },
  { key: 'bulldog', label: 'Bulldog' },
  { key: 'odin', label: 'Odin' },
  { key: 'ares', label: 'Ares' },
  { key: 'judge', label: 'Judge' },
  { key: 'bucky', label: 'Bucky' },
  { key: 'stinger', label: 'Stinger' },
  { key: 'frenzy', label: 'Frenzy' },
  { key: 'shorty', label: 'Shorty' },
  { key: 'bandit', label: 'Bandit' },
];

export const LeftLibrary: React.FC<LeftLibraryProps> = ({
  catalog,
  loading,
  error,
  onRetry,
  activeWeaponTab,
  onChangeWeaponTab,
  onQuickAssignSkin,
  onQuickAssignCard,
  onQuickAssignSpray,
  onTouchStartItem,
  wasJustDragged,
}) => {
  const [mode, setMode] = useState<LibraryMode>('skins');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(60);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSkins = useMemo(() => {
    if (!catalog) return [];
    const base =
      activeWeaponTab === 'all'
        ? catalog.skins
        : catalog.skinsByWeapon[activeWeaponTab] || [];
    if (!normalizedQuery) return base;
    return base.filter(
      (s) =>
        s.displayName.toLowerCase().includes(normalizedQuery) ||
        s.weaponName.toLowerCase().includes(normalizedQuery)
    );
  }, [catalog, activeWeaponTab, normalizedQuery]);

  const filteredCards = useMemo(() => {
    if (!catalog) return [];
    if (!normalizedQuery) return catalog.playerCards;
    return catalog.playerCards.filter((c) =>
      c.displayName.toLowerCase().includes(normalizedQuery)
    );
  }, [catalog, normalizedQuery]);

  const filteredSprays = useMemo(() => {
    if (!catalog) return [];
    if (!normalizedQuery) return catalog.sprays;
    return catalog.sprays.filter((s) =>
      s.displayName.toLowerCase().includes(normalizedQuery)
    );
  }, [catalog, normalizedQuery]);

  const handleDragStart = (e: React.DragEvent, payload: DragPayload) => {
    e.dataTransfer.setData('application/x-valorant-item', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const totalCount =
    mode === 'skins'
      ? filteredSkins.length
      : mode === 'cards'
        ? filteredCards.length
        : filteredSprays.length;

  return (
    <aside className="left-panel">
      <div className="panel-header">
        <div>
          <div className="panel-eyebrow">VALORANT-API LIVE</div>
          <h2 className="panel-title">Thư viện kho đồ</h2>
        </div>
        <span className="count-pill">{totalCount}</span>
      </div>

      {/* Mode Tabs */}
      <div className="mode-tabs">
        <button
          className={`mode-tab ${mode === 'skins' ? 'active' : ''}`}
          onClick={() => {
            setMode('skins');
            setVisibleCount(60);
          }}
        >
          <Sparkles size={14} />
          <span>Skin Súng</span>
        </button>
        <button
          className={`mode-tab ${mode === 'cards' ? 'active' : ''}`}
          onClick={() => {
            setMode('cards');
            setVisibleCount(60);
          }}
        >
          <ImageIcon size={14} />
          <span>Banner</span>
        </button>
        <button
          className={`mode-tab ${mode === 'sprays' ? 'active' : ''}`}
          onClick={() => {
            setMode('sprays');
            setVisibleCount(60);
          }}
        >
          <Smile size={14} />
          <span>Spray</span>
        </button>
      </div>

      {/* Search */}
      <div className="search-box">
        <Search size={15} className="search-icon" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(60);
          }}
          placeholder={
            mode === 'skins'
              ? 'Tìm skin (Kuronami, Champions, Araxys...)'
              : mode === 'cards'
                ? 'Tìm Banner / Player Card...'
                : 'Tìm Spray / Expressions...'
          }
        />
        {query && (
          <button className="clear-search" onClick={() => setQuery('')}>
            ×
          </button>
        )}
      </div>

      {/* Weapon category pills */}
      {mode === 'skins' && (
        <div className="weapon-tabs">
          {WEAPON_TABS.map((tab) => {
            const hasItems =
              tab.key === 'all' ||
              (catalog?.skinsByWeapon[tab.key]?.length || 0) > 0 ||
              WEAPON_DEFS.some((w) => w.key === tab.key);
            if (!hasItems) return null;
            return (
              <button
                key={tab.key}
                className={`weapon-pill ${activeWeaponTab === tab.key ? 'active' : ''}`}
                onClick={() => {
                  onChangeWeaponTab(tab.key);
                  setVisibleCount(60);
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Content Grid */}
      <div className="library-scroll">
        {loading && (
          <div className="library-state">
            <Loader2 size={28} className="spin" />
            <p>Đang tải kho skin từ Valorant-API...</p>
          </div>
        )}

        {error && !loading && (
          <div className="library-state error">
            <p>{error}</p>
            <button className="btn-secondary" onClick={onRetry}>
              <RefreshCw size={14} /> Thử tải lại
            </button>
          </div>
        )}

        {!loading && !error && catalog && mode === 'skins' && (
          <>
            <div className="skin-grid">
              {filteredSkins.slice(0, visibleCount).map((skin) => (
                <div
                  key={skin.uuid}
                  className="skin-card"
                  draggable
                  onDragStart={(e) => handleDragStart(e, { type: 'skin', skin })}
                  onTouchStart={(e) =>
                    onTouchStartItem(e, { type: 'skin', skin }, skin.displayName, skin.imageUrl)
                  }
                  onClick={() => {
                    if (wasJustDragged()) return;
                    onQuickAssignSkin(skin);
                  }}
                  title={`${skin.displayName} — Giữ để kéo thả hoặc chạm để lắp nhanh`}
                >
                  <div className="skin-card-top">
                    <span className="skin-weapon-tag">{skin.weaponName}</span>
                    {skin.chromas.length > 1 && (
                      <span className="chroma-badge">{skin.chromas.length} màu</span>
                    )}
                  </div>
                  <div className="skin-card-img-wrap">
                    <img
                      src={skin.imageUrl}
                      alt={skin.displayName}
                      loading="lazy"
                      crossOrigin="anonymous"
                    />
                  </div>
                  <div className="skin-card-name">
                    {skin.tierColor && (
                      <span
                        className="tier-dot"
                        style={{ backgroundColor: skin.tierColor }}
                      />
                    )}
                    <span>{skin.displayName}</span>
                  </div>
                </div>
              ))}
            </div>
            {filteredSkins.length > visibleCount && (
              <button
                className="load-more-btn"
                onClick={() => setVisibleCount((c) => c + 80)}
              >
                Xem thêm ({filteredSkins.length - visibleCount} skin còn lại)
              </button>
            )}
            {filteredSkins.length === 0 && (
              <div className="library-state">
                <p>Không tìm thấy skin nào khớp "{query}"</p>
              </div>
            )}
          </>
        )}

        {!loading && !error && catalog && mode === 'cards' && (
          <>
            <div className="card-grid">
              {filteredCards.slice(0, visibleCount).map((card) => (
                <div
                  key={card.uuid}
                  className="banner-card"
                  draggable
                  onDragStart={(e) => handleDragStart(e, { type: 'card', card })}
                  onTouchStart={(e) =>
                    onTouchStartItem(e, { type: 'card', card }, card.displayName, card.largeArt)
                  }
                  onClick={() => {
                    if (wasJustDragged()) return;
                    onQuickAssignCard(card);
                  }}
                  title={`${card.displayName} — Giữ để kéo vào cột Banner hoặc chạm để chọn`}
                >
                  <img
                    src={card.largeArt}
                    alt={card.displayName}
                    loading="lazy"
                    crossOrigin="anonymous"
                  />
                  <div className="banner-card-name">{card.displayName}</div>
                </div>
              ))}
            </div>
            {filteredCards.length > visibleCount && (
              <button
                className="load-more-btn"
                onClick={() => setVisibleCount((c) => c + 60)}
              >
                Xem thêm ({filteredCards.length - visibleCount} banner)
              </button>
            )}
          </>
        )}

        {!loading && !error && catalog && mode === 'sprays' && (
          <>
            <div className="spray-grid">
              {filteredSprays.slice(0, visibleCount).map((spray) => (
                <div
                  key={spray.uuid}
                  className="spray-card"
                  draggable
                  onDragStart={(e) => handleDragStart(e, { type: 'spray', spray })}
                  onTouchStart={(e) =>
                    onTouchStartItem(e, { type: 'spray', spray }, spray.displayName, spray.imageUrl)
                  }
                  onClick={() => {
                    if (wasJustDragged()) return;
                    onQuickAssignSpray(spray);
                  }}
                  title={`${spray.displayName} — Giữ để kéo vào vòng Expressions hoặc chạm để thêm`}
                >
                  <img
                    src={spray.imageUrl}
                    alt={spray.displayName}
                    loading="lazy"
                    crossOrigin="anonymous"
                  />
                  <div className="spray-card-name">{spray.displayName}</div>
                </div>
              ))}
            </div>
            {filteredSprays.length > visibleCount && (
              <button
                className="load-more-btn"
                onClick={() => setVisibleCount((c) => c + 60)}
              >
                Xem thêm ({filteredSprays.length - visibleCount} spray)
              </button>
            )}
          </>
        )}
      </div>

      <div className="library-footer-tip">
        <strong>Mẹo điện thoại:</strong> Giữ ~0.3s để kéo thả skin vào bất kỳ ô nào, hoặc chạm nhanh để lắp ngay.
      </div>
    </aside>
  );
};
