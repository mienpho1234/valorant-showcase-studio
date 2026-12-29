import React, { useState } from 'react';
import { Plus, Shuffle, Trash2, X, Image as ImageIcon } from 'lucide-react';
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
  onClearExtraSlot: (sectionId: string, slotIndex: number) => void;
  onAddExtraSection: (weaponKey: string, title?: string) => void;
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
        title: 'SÚNG PHỤ',
        keys: ['classic', 'shorty', 'frenzy', 'ghost', 'bandit', 'sheriff'],
      },
    ],
  },
  {
    groups: [
      { title: 'SMG', keys: ['stinger', 'spectre'] },
      { title: 'SÚNG SĂN', keys: ['bucky', 'judge'] },
      { title: 'CẬN CHIẾN', keys: ['melee'] },
    ],
  },
  {
    groups: [
      {
        title: 'SÚNG TRƯỜNG',
        keys: ['bulldog', 'guardian', 'phantom', 'vandal'],
      },
    ],
  },
  {
    groups: [
      { title: 'SÚNG BẮN TỈA', keys: ['marshal', 'outlaw', 'operator'] },
      { title: 'SÚNG MÁY', keys: ['ares', 'odin'] },
    ],
  },
];

const WEAPON_LABEL_MAP: Record<string, string> = Object.fromEntries(
  WEAPON_DEFS.map((w) => [w.key, w.viLabel])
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
  onClearExtraSlot,
  onAddExtraSection,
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
    const displayLabel = assignment
      ? assignment.weaponName
      : WEAPON_LABEL_MAP[weaponKey] || weaponKey.toUpperCase();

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

    return (
      <div key={section.id} className="extra-section-card">
        <div className="extra-section-header">
          <div className="extra-section-title">
            <span className="extra-accent-bar" />
            <span>
              {section.title} — {filledCount} SKIN
            </span>
          </div>
          <div className="extra-section-actions" data-export-hide="true">
            <button
              type="button"
              className="extra-hdr-btn"
              onClick={() => onAddExtraSlot(section.id)}
              title="Thêm ô trống kéo thả skin"
            >
              <Plus size={13} /> Thêm ô
            </button>
            <button
              type="button"
              className="extra-hdr-btn danger"
              onClick={() => onRemoveExtraSection(section.id)}
              title="Xóa mục này"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="extra-slots-grid">
          {section.slots.map((assignment, idx) => {
            const targetKey = `extra:${section.id}:${idx}`;
            const isOver = dragOverId === targetKey;
            const isSelected =
              selectedTarget?.kind === 'extra' &&
              selectedTarget.sectionId === section.id &&
              selectedTarget.slotIndex === idx;

            return (
              <div
                key={idx}
                className={[
                  'weapon-slot extra-slot',
                  assignment ? 'filled' : 'empty',
                  assignment?.highlighted ? 'highlighted' : '',
                  isSelected ? 'selected' : '',
                  isOver ? 'drag-over' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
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
                  setDragOverId(targetKey);
                }}
                onDragLeave={() => {
                  if (dragOverId === targetKey) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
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
                  <>
                    <img
                      src={assignment.imageUrl}
                      alt={assignment.skinName}
                      className="slot-skin-img"
                      crossOrigin="anonymous"
                    />
                    <div className="slot-label-row">
                      <span className="slot-weapon-label">{assignment.weaponName}</span>
                      <span className="slot-skin-sub">{assignment.skinName}</span>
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
                  <div className="extra-empty-hint" data-export-hide="true">
                    <Plus size={16} />
                    <span>Kéo thả skin</span>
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
                      <X size={12} />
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
                        <Trash2 size={11} />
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
      <div
        ref={posterRef}
        className={`poster-root theme-${config.theme}`}
      >
        {/* Background decorative slashes */}
        <div className="poster-bg-accents" aria-hidden="true">
          <div className="accent-slash slash-top-left" />
          <div className="accent-chevron-top" />
          <div className="accent-slash slash-right-1" />
          <div className="accent-slash slash-right-2" />
          <div className="accent-glow-bottom-right" />
        </div>

        {/* Top Shop Header */}
        <header className="poster-header">
          <div className="poster-shop-name">{config.shopName || 'FatStore'}</div>
          <div className="poster-tagline">
            {config.tagline || 'Hỗ trợ thu mua acc'}
          </div>
        </header>

        {/* Optional In-game Top Stats Bar */}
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

        {/* Main Content Row: Collection Frame + Optional Banner + Right Agent/QR/Price */}
        <div className="poster-main-row">
          {/* Glowing Frame containing the Weapon Grid */}
          <div className="collection-frame">
            <div className="collection-columns">
              {COLUMN_LAYOUT.map((col, colIdx) => (
                <div key={colIdx} className="collection-col">
                  {col.groups.map((group) => (
                    <div key={group.title} className="weapon-group">
                      <div className="weapon-group-title">{group.title}</div>
                      <div className="weapon-group-slots">
                        {group.keys.map((key) => renderMainSlot(key))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}

              {/* Optional Player Card & Expressions Column */}
              {config.showBannerPanel && (
                <div className="collection-col banner-col">
                  <div className="weapon-group">
                    <div className="weapon-group-title">PLAYER CARD</div>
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

          {/* Right Brand Sidebar: Status + Raze/Fade Art + Zalo QR + Price */}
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
        </div>

        {/* Footer Info Bar: Summary | Ms | Region */}
        <footer className="poster-footer">
          <div className="footer-summary">{displaySummary}</div>
          <div className="footer-ms">Ms:{config.msCode || '000'}</div>
          <div className="footer-region">
            REGION: {config.region || 'VNM'}
          </div>
        </footer>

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
                  { key: 'melee', label: 'CẬN CHIẾN' },
                  { key: 'operator', label: 'OPERATOR' },
                  { key: 'sheriff', label: 'SHERIFF' },
                  { key: 'ghost', label: 'GHOST' },
                  { key: 'classic', label: 'CLASSIC' },
                  { key: 'spectre', label: 'SPECTRE' },
                  { key: 'guardian', label: 'GUARDIAN' },
                  { key: 'marshal', label: 'MARSHAL' },
                  { key: 'outlaw', label: 'OUTLAW' },
                  { key: 'odin', label: 'ODIN' },
                  { key: 'any', label: 'KHÁC / TỔNG HỢP' },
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
