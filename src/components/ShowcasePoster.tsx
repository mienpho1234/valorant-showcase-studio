import React, { useState } from 'react';
import {
  Plus,
  Shuffle,
  Trash2,
  X,
  Image as ImageIcon,
  Settings,
  ShoppingCart,
  Shield,
  Award,
  Layers,
  Crosshair,
} from 'lucide-react';
import {
  DragPayload,
  ExtraSection,
  ProjectState,
  SlotAssignment,
  ValorantCatalog,
  WEAPON_DEFS,
} from '../types';

export interface SelectedTarget {
  kind: 'main' | 'extra';
  slotId?: string;
  sectionId?: string;
  slotIndex?: number;
}

interface ShowcasePosterProps {
  posterRef: React.RefObject<HTMLDivElement | null>;
  state: ProjectState;
  catalog: ValorantCatalog | null;
  selectedTarget: SelectedTarget | null;
  onSelectTarget: (target: SelectedTarget | null) => void;
  onDropMainSlot: (slotId: string, payload: DragPayload) => void;
  onClearMainSlot: (slotId: string) => void;
  onDropExtraSlot: (sectionId: string, slotIndex: number, payload: DragPayload) => void;
  onDropExtraSectionAppend: (sectionId: string, payload: DragPayload) => void;
  onClearExtraSlot: (sectionId: string, slotIndex: number) => void;
  onAddExtraSection: (weaponKey: string, title?: string) => void;
  onUpdateExtraSection: (
    sectionId: string,
    patch: Partial<Pick<ExtraSection, 'itemScale' | 'rotation' | 'rowHeight' | 'customRotation' | 'title'>>
  ) => void;
  onAddExtraSlot: (sectionId: string) => void;
  onRemoveExtraSlot: (sectionId: string, slotIndex: number) => void;
  onRemoveExtraSection: (sectionId: string) => void;
  onDropPlayerCard: (payload: DragPayload) => void;
  onClearPlayerCard: () => void;
  onDropExpression: (index: number, payload: DragPayload) => void;
  onClearExpression: (index: number) => void;
  computedSummary: string;
}

const COLUMN_LAYOUT = [
  {
    groups: [
      {
        enTitle: 'SIDEARMS',
        viTitle: 'SÚNG PHỤ',
        keys: ['classic', 'shorty', 'frenzy', 'ghost', 'bandit', 'sheriff'],
      },
    ],
  },
  {
    groups: [
      { enTitle: 'SMGS', viTitle: 'SMG', keys: ['stinger', 'spectre'] },
      { enTitle: 'SHOTGUNS', viTitle: 'SÚNG SĂN', keys: ['bucky', 'judge'] },
      { enTitle: 'MELEE', viTitle: 'CẬN CHIẾN', keys: ['melee'] },
    ],
  },
  {
    groups: [
      {
        enTitle: 'RIFLES',
        viTitle: 'SÚNG TRƯỜNG',
        keys: ['bulldog', 'guardian', 'phantom', 'vandal'],
      },
    ],
  },
  {
    groups: [
      {
        enTitle: 'SNIPER RIFLES',
        viTitle: 'SÚNG BẮN TỈA',
        keys: ['marshal', 'outlaw', 'operator'],
      },
      { enTitle: 'MACHINE GUNS', viTitle: 'SÚNG MÁY', keys: ['ares', 'odin'] },
    ],
  },
];

const WEAPON_LABEL_VI: Record<string, string> = Object.fromEntries(
  WEAPON_DEFS.map((w) => [w.key, w.viLabel])
);
const WEAPON_LABEL_EN: Record<string, string> = Object.fromEntries(
  WEAPON_DEFS.map((w) => [w.key, w.label])
);

function parseDragPayload(e: React.DragEvent): DragPayload | null {
  try {
    const raw = e.dataTransfer.getData('application/x-valorant-item');
    if (!raw) return null;
    return JSON.parse(raw) as DragPayload;
  } catch {
    return null;
  }
}

export const ShowcasePoster: React.FC<ShowcasePosterProps> = ({
  posterRef,
  state,
  catalog,
  selectedTarget,
  onSelectTarget,
  onDropMainSlot,
  onClearMainSlot,
  onDropExtraSlot,
  onDropExtraSectionAppend,
  onClearExtraSlot,
  onAddExtraSection,
  onUpdateExtraSection,
  onAddExtraSlot,
  onRemoveExtraSlot,
  onRemoveExtraSection,
  onDropPlayerCard,
  onClearPlayerCard,
  onDropExpression,
  onClearExpression,
  computedSummary,
}) => {
  const { config, slots, extraSections, playerCard, expressions } = state;
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [showAddWeaponPicker, setShowAddWeaponPicker] = useState(false);

  const isGameTheme = config.theme === 'game';
  const showBannerCol = isGameTheme || config.showBannerPanel;

  const characterUrl =
    config.customCharacterUrl ||
    (config.theme === 'raze' ? catalog?.agents.raze : catalog?.agents.fade) ||
    '';

  const handleMainDragStart = (
    e: React.DragEvent,
    slotId: string,
    assignment: SlotAssignment
  ) => {
    const payload: DragPayload = {
      type: 'slot-move',
      fromSlotId: slotId,
      assignment,
    };
    e.dataTransfer.setData('application/x-valorant-item', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleExtraDragStart = (
    e: React.DragEvent,
    sectionId: string,
    slotIndex: number,
    assignment: SlotAssignment
  ) => {
    const payload: DragPayload = {
      type: 'extra-move',
      sectionId,
      slotIndex,
      assignment,
    };
    e.dataTransfer.setData('application/x-valorant-item', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'move';
  };

  const renderMainSlot = (weaponKey: string) => {
    const assignment = slots[weaponKey] || null;
    const isSelected =
      selectedTarget?.kind === 'main' && selectedTarget.slotId === weaponKey;
    const isOver = dragOverId === `main:${weaponKey}`;
    const defaultIcon = catalog?.defaultWeaponIcons[weaponKey];
    const fallbackLabel = isGameTheme
      ? WEAPON_LABEL_EN[weaponKey] || weaponKey.toUpperCase()
      : WEAPON_LABEL_VI[weaponKey] || weaponKey.toUpperCase();
    const displayLabel = assignment
      ? isGameTheme && assignment.weaponKey === 'melee'
        ? 'MELEE'
        : assignment.weaponName
      : fallbackLabel;

    return (
      <div
        key={weaponKey}
        className={[
          'weapon-slot',
          assignment ? 'filled' : 'empty',
          assignment?.highlighted ? 'highlighted' : '',
          isSelected ? 'selected' : '',
          isOver ? 'drag-over' : '',
          weaponKey === 'melee' ? 'melee-slot' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={(e) => {
          e.stopPropagation();
          onSelectTarget({ kind: 'main', slotId: weaponKey });
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOverId(`main:${weaponKey}`);
        }}
        onDragLeave={() => {
          if (dragOverId === `main:${weaponKey}`) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOverId(null);
          const payload = parseDragPayload(e);
          if (payload) onDropMainSlot(weaponKey, payload);
        }}
        draggable={Boolean(assignment)}
        onDragStart={(e) => {
          if (assignment) handleMainDragStart(e, weaponKey, assignment);
        }}
      >
        {assignment ? (
          <>
            <img
              src={assignment.imageUrl}
              alt={assignment.skinName}
              className="slot-skin-img"
              crossOrigin="anonymous"
            />
            <div className="slot-label-row">
              <span className="slot-weapon-label">{displayLabel}</span>
              <span className="slot-skin-sub" title={assignment.skinName}>
                {assignment.skinName}
              </span>
            </div>
            {assignment.tierIcon && (
              <img
                src={assignment.tierIcon}
                alt="tier"
                className="slot-tier-badge"
                crossOrigin="anonymous"
              />
            )}
          </>
        ) : (
          <>
            {defaultIcon && (
              <img
                src={defaultIcon}
                alt={displayLabel}
                className="slot-silhouette-img"
                crossOrigin="anonymous"
              />
            )}
            {config.emptySlotMode === 'random' && (
              <div className="slot-random-overlay" title="Random">
                <Shuffle size={20} strokeWidth={2.3} />
              </div>
            )}
            <div className="slot-label-row">
              <span className="slot-weapon-label muted">{displayLabel}</span>
            </div>
          </>
        )}

        {/* Hover Quick Actions (hidden during PNG export) */}
        <div className="slot-hover-actions" data-export-hide="true">
          <button
            type="button"
            className="slot-mini-btn add"
            title={`Thêm mục skin ${displayLabel} ở bên dưới`}
            onClick={(e) => {
              e.stopPropagation();
              onAddExtraSection(weaponKey, displayLabel);
            }}
          >
            <Plus size={12} />
          </button>
          {assignment && (
            <button
              type="button"
              className="slot-mini-btn remove"
              title="Xóa về Random"
              onClick={(e) => {
                e.stopPropagation();
                onClearMainSlot(weaponKey);
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderExtraSection = (section: ExtraSection) => {
    const filledCount = section.slots.filter(Boolean).length;
    const isSecDragOver = dragOverId === `sec:${section.id}`;
    const itemScale = section.itemScale ?? 100;
    const sectionRotation = section.rotation ?? 0;
    const rowHeight = section.rowHeight ?? 104;

    return (
      <div
        key={section.id}
        className={`extra-strip-wrapper ${isSecDragOver ? 'drag-over-strip' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (dragOverId !== `sec:${section.id}` && !dragOverId?.startsWith(`extra:${section.id}:`)) {
            setDragOverId(`sec:${section.id}`);
          }
        }}
        onDragLeave={() => {
          if (dragOverId === `sec:${section.id}`) setDragOverId(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOverId(null);
          const payload = parseDragPayload(e);
          if (payload) onDropExtraSectionAppend(section.id, payload);
        }}
      >
        <div className="extra-strip-toprow">
          <div className="extra-strip-title">
            <span>
              {section.title} • {filledCount} SKIN
            </span>
          </div>

          {/* Compact inline controls for Rotation, Scale & Height (hidden on PNG export) */}
          <div
            className="extra-strip-controls"
            data-export-hide="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ctrl-pill-group" title="Xoay nhanh toàn bộ súng trong mục">
              <button
                type="button"
                className={`ctrl-pill ${sectionRotation === 0 ? 'active' : ''}`}
                onClick={() =>
                  onUpdateExtraSection(section.id, {
                    rotation: 0,
                    customRotation: true,
                  })
                }
              >
                Ngang 0°
              </button>
              <button
                type="button"
                className={`ctrl-pill ${sectionRotation === 30 ? 'active' : ''}`}
                onClick={() =>
                  onUpdateExtraSection(section.id, {
                    rotation: 30,
                    customRotation: true,
                  })
                }
              >
                Nghiêng 30°
              </button>
              <button
                type="button"
                className={`ctrl-pill ${sectionRotation === 90 ? 'active' : ''}`}
                onClick={() =>
                  onUpdateExtraSection(section.id, {
                    rotation: 90,
                    customRotation: true,
                  })
                }
              >
                Dọc 90°
              </button>
            </div>

            <label className="ctrl-slider" title="Chỉnh góc xoay tùy ý">
              <span>Xoay {sectionRotation}°</span>
              <input
                type="range"
                min={-90}
                max={90}
                step={5}
                value={sectionRotation}
                onChange={(e) =>
                  onUpdateExtraSection(section.id, {
                    rotation: Number(e.target.value),
                    customRotation: true,
                  })
                }
              />
            </label>

            <label className="ctrl-slider" title="Chỉnh kích thước súng">
              <span>Cỡ {itemScale}%</span>
              <input
                type="range"
                min={55}
                max={145}
                step={5}
                value={itemScale}
                onChange={(e) =>
                  onUpdateExtraSection(section.id, {
                    itemScale: Number(e.target.value),
                  })
                }
              />
            </label>

            <label className="ctrl-slider" title="Chỉnh chiều cao khung (tinh gọn)">
              <span>Cao {rowHeight}px</span>
              <input
                type="range"
                min={68}
                max={156}
                step={4}
                value={rowHeight}
                onChange={(e) =>
                  onUpdateExtraSection(section.id, {
                    rowHeight: Number(e.target.value),
                  })
                }
              />
            </label>

            <button
              type="button"
              className="extra-hdr-btn"
              onClick={() => onAddExtraSlot(section.id)}
              title="Thêm ô trống kéo thả skin"
            >
              <Plus size={12} /> Ô
            </button>
            <button
              type="button"
              className="extra-hdr-btn danger"
              onClick={() => onRemoveExtraSection(section.id)}
              title="Xóa mục này"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {/* Clean compact showcase box (max 9 slots per row, wraps cleanly to next row) */}
        <div
          className="extra-strip-box"
          style={{
            minHeight: `${rowHeight}px`,
            gridTemplateColumns: `repeat(${Math.max(1, Math.min(section.slots.length, 9))}, minmax(0, 1fr))`,
          }}
        >
          {section.slots.map((assignment, idx) => {
            const targetKey = `extra:${section.id}:${idx}`;
            const isOver = dragOverId === targetKey;
            const isSelected =
              selectedTarget?.kind === 'extra' &&
              selectedTarget.sectionId === section.id &&
              selectedTarget.slotIndex === idx;

            const finalScale = (assignment?.scale ?? itemScale) / 100;
            const finalRotation = assignment?.rotation ?? sectionRotation;

            return (
              <div
                key={idx}
                data-export-hide={!assignment ? 'true' : undefined}
                className={[
                  'extra-strip-item',
                  assignment ? 'filled' : 'empty',
                  isSelected ? 'selected' : '',
                  isOver ? 'drag-over' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  height: `${Math.max(58, rowHeight - 14)}px`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTarget({
                    kind: 'extra',
                    sectionId: section.id,
                    slotIndex: idx,
                  });
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOverId(targetKey);
                }}
                onDragLeave={() => {
                  if (dragOverId === targetKey) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDragOverId(null);
                  const payload = parseDragPayload(e);
                  if (payload) onDropExtraSlot(section.id, idx, payload);
                }}
                draggable={Boolean(assignment)}
                onDragStart={(e) => {
                  if (assignment) handleExtraDragStart(e, section.id, idx, assignment);
                }}
              >
                {assignment ? (
                  <img
                    src={assignment.imageUrl}
                    alt={assignment.skinName}
                    title={`${assignment.skinName} (Bấm để chỉnh cỡ/xoay/màu)`}
                    className="extra-strip-img"
                    style={{
                      transform: `rotate(${finalRotation}deg) scale(${finalScale})`,
                    }}
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="extra-empty-hint">
                    <Plus size={14} />
                    <span>Kéo skin</span>
                  </div>
                )}

                <div className="slot-hover-actions" data-export-hide="true">
                  {assignment ? (
                    <button
                      type="button"
                      className="slot-mini-btn remove"
                      title="Xóa skin khỏi ô"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearExtraSlot(section.id, idx);
                      }}
                    >
                      <X size={11} />
                    </button>
                  ) : (
                    section.slots.length > 1 && (
                      <button
                        type="button"
                        className="slot-mini-btn remove"
                        title="Xóa ô trống"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveExtraSlot(section.id, idx);
                        }}
                      >
                        <Trash2 size={10} />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const displaySummary = config.autoSummary ? computedSummary : config.summaryText;

  return (
    <div className="poster-stage" onClick={() => onSelectTarget(null)}>
      <div ref={posterRef} className={`poster-root theme-${config.theme}`}>
        {/* Decorative accents only for Shop themes (Raze / Fade) */}
        {!isGameTheme && (
          <div className="poster-bg-accents" aria-hidden="true">
            <div className="accent-slash slash-top-left" />
            <div className="accent-chevron-top" />
            <div className="accent-slash slash-right-1" />
            <div className="accent-slash slash-right-2" />
            <div className="accent-glow-bottom-right" />
          </div>
        )}

        {/* IN-GAME VALORANT HEADER */}
        {isGameTheme ? (
          <header className="ingame-topbar">
            <div className="ingame-topbar-left">
              <div className="ingame-play-ribbon">
                <span className="ingame-v-mark">V</span>
                <span>PLAY</span>
              </div>
              <div className="ingame-nav-icons">
                <span className="ingame-nav-icon"><Shield size={15} /></span>
                <span className="ingame-nav-icon"><Award size={15} /></span>
                <span className="ingame-nav-icon"><Crosshair size={15} /></span>
                <span className="ingame-nav-icon active"><Layers size={15} /></span>
                <span className="ingame-nav-icon"><ShoppingCart size={15} /></span>
              </div>
            </div>

            {config.showTopStats && (
              <div className="ingame-topbar-right">
                <span className="ingame-currency vp">VP {config.vp}</span>
                <span className="ingame-currency rp">RP {config.rp}</span>
                <span className="ingame-currency kc">KC {config.kc}</span>
                <Settings size={15} className="ingame-settings-icon" />
              </div>
            )}
          </header>
        ) : (
          <>
            {/* SHOP HEADER (FatStore) */}
            <header className="poster-header">
              <div className="poster-shop-name">{config.shopName || 'FatStore'}</div>
              <div className="poster-tagline">
                {config.tagline || 'Hỗ trợ thu mua acc'}
              </div>
            </header>

            {config.showTopStats && (
              <div className="poster-gamestats-bar">
                <div className="gamestats-left">
                  <span className="gamestats-play-badge">COLLECTION</span>
                  <span className="gamestats-account">{config.accountName}</span>
                  <span className="gamestats-level">LV {config.level}</span>
                </div>
                <div className="gamestats-right">
                  <span className="currency-chip vp">VP {config.vp}</span>
                  <span className="currency-chip rp">RP {config.rp}</span>
                  <span className="currency-chip kc">KC {config.kc}</span>
                </div>
              </div>
            )}
          </>
        )}

        {isGameTheme && (
          <div className="ingame-subbar">
            <span className="ingame-collection-label">▸ COLLECTION</span>
            {config.accountName && (
              <span className="ingame-account-pill">
                {config.accountName} • LV {config.level}
              </span>
            )}
          </div>
        )}

        {/* Main Content Row */}
        <div className="poster-main-row">
          {/* Collection Frame */}
          <div className="collection-frame">
            <div className="collection-columns">
              {COLUMN_LAYOUT.map((col, colIdx) => (
                <div key={colIdx} className="collection-col">
                  {col.groups.map((group) => (
                    <div key={group.enTitle} className="weapon-group">
                      <div className="weapon-group-title">
                        {isGameTheme ? group.enTitle : group.viTitle}
                      </div>
                      <div className="weapon-group-slots">
                        {group.keys.map((key) => renderMainSlot(key))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}

              {/* Player Card & Expressions Column */}
              {showBannerCol && (
                <div className="collection-col banner-col">
                  <div className="weapon-group">
                    <div className="weapon-group-title">PLAYER CARDS</div>
                    <div
                      className={`player-card-slot ${
                        dragOverId === 'player-card' ? 'drag-over' : ''
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverId('player-card');
                      }}
                      onDragLeave={() => {
                        if (dragOverId === 'player-card') setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverId(null);
                        const payload = parseDragPayload(e);
                        if (payload) onDropPlayerCard(payload);
                      }}
                    >
                      {playerCard ? (
                        <>
                          <img
                            src={playerCard.imageUrl}
                            alt={playerCard.displayName}
                            className="player-card-img"
                            crossOrigin="anonymous"
                          />
                          <button
                            type="button"
                            className="slot-mini-btn remove card-clear-btn"
                            data-export-hide="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              onClearPlayerCard();
                            }}
                          >
                            <X size={12} />
                          </button>
                        </>
                      ) : (
                        <div className="player-card-placeholder">
                          <ImageIcon size={24} />
                          <span>Kéo Banner vào đây</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="weapon-group">
                    <div className="weapon-group-title">EXPRESSIONS</div>
                    <div className="expressions-wheel">
                      {expressions.map((sp, i) => {
                        const key = `expr:${i}`;
                        return (
                          <div
                            key={i}
                            className={`expr-slot expr-pos-${i} ${
                              dragOverId === key ? 'drag-over' : ''
                            }`}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setDragOverId(key);
                            }}
                            onDragLeave={() => {
                              if (dragOverId === key) setDragOverId(null);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              setDragOverId(null);
                              const payload = parseDragPayload(e);
                              if (payload) onDropExpression(i, payload);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (sp) onClearExpression(i);
                            }}
                            title={
                              sp
                                ? `${sp.displayName} (Bấm để xóa)`
                                : 'Kéo Spray từ thư viện vào đây'
                            }
                          >
                            {sp ? (
                              <img
                                src={sp.imageUrl}
                                alt={sp.displayName}
                                crossOrigin="anonymous"
                              />
                            ) : (
                              <span className="expr-dot">+</span>
                            )}
                          </div>
                        );
                      })}
                      <div className="expr-center-dot" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Brand Sidebar ONLY for Shop themes (Raze / Fade) */}
          {!isGameTheme && (
            <div className="poster-brand-sidebar">
              <div className="brand-status-title">
                {(config.statusTitle || 'ACC DEAD MAIL')
                  .split('\n')
                  .map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
              </div>

              <div className="brand-visual-stack">
                {characterUrl && (
                  <img
                    src={characterUrl}
                    alt={config.theme === 'raze' ? 'Raze' : 'Fade'}
                    className="brand-agent-art"
                    crossOrigin="anonymous"
                  />
                )}

                {config.qrImageUrl && (
                  <div className="brand-qr-frame">
                    <img
                      src={config.qrImageUrl}
                      alt="QR Zalo"
                      className="brand-qr-img"
                      crossOrigin="anonymous"
                    />
                  </div>
                )}
              </div>

              <div className="brand-price-block">
                <div className="price-label">PRICE</div>
                <div className="price-main-box">
                  <span>{config.price || '0'}</span>
                </div>
                {config.originalPrice.trim() && (
                  <div className="price-original">{config.originalPrice}</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Info Bar ONLY for Shop themes */}
        {!isGameTheme && (
          <footer className="poster-footer">
            <div className="footer-summary">{displaySummary}</div>
            <div className="footer-ms">Ms:{config.msCode || '000'}</div>
            <div className="footer-region">
              REGION: {config.region || 'VNM'}
            </div>
          </footer>
        )}

        {/* Extra Skins Showcase Sections (inside poster so exported PNG includes them!) */}
        {extraSections.length > 0 && (
          <div className="poster-extra-wrapper">
            {extraSections.map((sec) => renderExtraSection(sec))}
          </div>
        )}
      </div>

      {/* Add Extra Weapon Section Button (outside exported poster cleanly) */}
      <div className="stage-bottom-bar" data-export-hide="true">
        <div className="add-section-wrap">
          <button
            type="button"
            className="add-weapon-section-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowAddWeaponPicker((v) => !v);
            }}
          >
            <Plus size={16} />
            <span>Thêm mục skin súng ở dưới (cho súng có nhiều skin)</span>
          </button>

          {showAddWeaponPicker && (
            <div
              className="weapon-picker-popover"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="popover-title">Chọn loại súng muốn thêm mục bên dưới:</div>
              <div className="popover-grid">
                {[
                  { key: 'vandal', label: 'VANDAL' },
                  { key: 'phantom', label: 'PHANTOM' },
                  { key: 'melee', label: 'MELEE' },
                  { key: 'operator', label: 'OPERATOR' },
                  { key: 'sheriff', label: 'SHERIFF' },
                  { key: 'ghost', label: 'GHOST' },
                  { key: 'classic', label: 'CLASSIC' },
                  { key: 'spectre', label: 'SPECTRE' },
                  { key: 'guardian', label: 'GUARDIAN' },
                  { key: 'marshal', label: 'MARSHAL' },
                  { key: 'outlaw', label: 'OUTLAW' },
                  { key: 'odin', label: 'ODIN' },
                  { key: 'any', label: 'KHÁC' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className="popover-weapon-btn"
                    onClick={() => {
                      onAddExtraSection(item.key, item.label);
                      setShowAddWeaponPicker(false);
                    }}
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
