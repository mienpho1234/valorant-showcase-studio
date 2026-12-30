import React, { useState } from 'react';
import {
  Plus,
  CopyPlus,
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
  AgentThemeOption,
  DragPayload,
  ExtraSection,
  ProjectState,
  SlotAssignment,
  ValorantCatalog,
  WEAPON_DEFS,
} from '../types';

export interface SelectedTarget {
  kind: 'main' | 'mini' | 'extra';
  slotId?: string;
  miniIndex?: number;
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
  onAddMiniSlot: (slotId: string) => void;
  onDropMiniSlot: (slotId: string, miniIndex: number, payload: DragPayload) => void;
  onRemoveMiniSlot: (slotId: string, miniIndex: number) => void;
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
  touchHoverTargetId: string | null;
  onTouchStartItem: (
    e: React.TouchEvent,
    payload: DragPayload,
    label: string,
    imageUrl: string
  ) => void;
}

const COLUMN_LAYOUT = [
  {
    colClass: 'col-sidearms',
    groups: [
      {
        enTitle: 'SIDEARMS',
        viTitle: 'SÚNG PHỤ',
        flexWeight: 6,
        keys: ['classic', 'shorty', 'frenzy', 'ghost', 'bandit', 'sheriff'],
      },
    ],
  },
  {
    colClass: 'col-smg-shotgun-melee',
    groups: [
      { enTitle: 'SMGS', viTitle: 'SMG', flexWeight: 2, keys: ['stinger', 'spectre'] },
      { enTitle: 'SHOTGUNS', viTitle: 'SÚNG SĂN', flexWeight: 2, keys: ['bucky', 'judge'] },
      { enTitle: 'MELEE', viTitle: 'CẬN CHIẾN', flexWeight: 1.18, keys: ['melee'] },
    ],
  },
  {
    colClass: 'col-rifles',
    groups: [
      {
        enTitle: 'RIFLES',
        viTitle: 'SÚNG TRƯỜNG',
        flexWeight: 5,
        keys: ['bulldog', 'guardian', 'warden', 'phantom', 'vandal'],
      },
    ],
  },
  {
    colClass: 'col-snipers-heavy',
    groups: [
      {
        enTitle: 'SNIPER RIFLES',
        viTitle: 'SÚNG BẮN TỈA',
        flexWeight: 3,
        keys: ['marshal', 'outlaw', 'operator'],
      },
      { enTitle: 'MACHINE GUNS', viTitle: 'SÚNG MÁY', flexWeight: 2, keys: ['ares', 'odin'] },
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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(255, 106, 26, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const ShowcasePoster: React.FC<ShowcasePosterProps> = ({
  posterRef,
  state,
  catalog,
  selectedTarget,
  onSelectTarget,
  onDropMainSlot,
  onClearMainSlot,
  onAddMiniSlot,
  onDropMiniSlot,
  onRemoveMiniSlot,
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
  touchHoverTargetId,
  onTouchStartItem,
}) => {
  const { config, slots, miniSlots, extraSections, playerCard, expressions } = state;
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [showAddWeaponPicker, setShowAddWeaponPicker] = useState(false);

  const isGameTheme = config.theme === 'game';
  const showBannerCol = isGameTheme || config.showBannerPanel;

  // Resolve active Agent for dynamic colors & portrait in Shop modes
  const activeAgent: AgentThemeOption | undefined = catalog?.agentList.find(
    (a) => a.key === (config.agentKey || (config.theme === 'fade' ? 'fade' : 'raze'))
  );

  const characterUrl =
    config.customCharacterUrl ||
    activeAgent?.fullPortrait ||
    (config.theme === 'fade' ? catalog?.agents.fade : catalog?.agents.raze) ||
    '';

  const dynamicThemeStyle: React.CSSProperties | undefined = !isGameTheme
    ? ({
        '--theme-primary': activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff6a1a'),
        '--theme-secondary': activeAgent?.secondaryColor || (config.theme === 'fade' ? '#d91c5c' : '#ff2e4c'),
        '--theme-bg-tint': activeAgent?.bgTint || (config.theme === 'fade' ? '#160710' : '#1a0e0a'),
        '--theme-glow': hexToRgba(
          activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff6a1a'),
          0.45
        ),
        '--theme-glow-soft': hexToRgba(
          activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff6a1a'),
          0.26
        ),
        '--theme-border-soft': hexToRgba(
          activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff6a1a'),
          0.45
        ),
        '--frame-border-top': activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff7b24'),
        '--price-border': activeAgent?.primaryColor || (config.theme === 'fade' ? '#ff2255' : '#ff7b24'),
      } as React.CSSProperties)
    : undefined;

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
    const minis = miniSlots[weaponKey] || [];
    const isSelected =
      selectedTarget?.kind === 'main' && selectedTarget.slotId === weaponKey;
    const isOver =
      dragOverId === `main:${weaponKey}` || touchHoverTargetId === `main:${weaponKey}`;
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
        data-drop-target={`main:${weaponKey}`}
        className={[
          'weapon-slot',
          assignment ? 'filled' : 'empty',
          assignment?.highlighted ? 'highlighted' : '',
          isSelected ? 'selected' : '',
          isOver ? 'drag-over' : '',
          weaponKey === 'melee' ? 'melee-slot' : '',
          minis.length > 0 ? 'has-minis' : '',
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
        onTouchStart={(e) => {
          if (assignment) {
            onTouchStartItem(
              e,
              { type: 'slot-move', fromSlotId: weaponKey, assignment },
              assignment.skinName,
              assignment.imageUrl
            );
          }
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
            {assignment.tierIcon && minis.length === 0 && (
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
                <Shuffle size={19} strokeWidth={2.3} />
              </div>
            )}
            <div className="slot-label-row">
              <span className="slot-weapon-label muted">{displayLabel}</span>
            </div>
          </>
        )}

        {/* MINI SUB-SLOTS TRAY (bottom-right compact skin boxes like the reference!) */}
        {minis.length > 0 && (
          <div
            className="mini-slots-tray"
            onClick={(e) => e.stopPropagation()}
          >
            {minis.map((mini, mIdx) => {
              const miniDragKey = `mini:${weaponKey}:${mIdx}`;
              const isMiniSelected =
                selectedTarget?.kind === 'mini' &&
                selectedTarget.slotId === weaponKey &&
                selectedTarget.miniIndex === mIdx;
              const isMiniOver =
                dragOverId === miniDragKey || touchHoverTargetId === miniDragKey;

              return (
                <div
                  key={mIdx}
                  data-drop-target={miniDragKey}
                  data-export-hide={!mini ? 'true' : undefined}
                  className={[
                    'mini-sub-slot',
                    mini ? 'filled' : 'empty',
                    isMiniSelected ? 'selected' : '',
                    isMiniOver ? 'drag-over' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  title={
                    mini
                      ? `${mini.skinName} (Bấm để đổi màu/xóa)`
                      : 'Kéo thả skin lẻ vào ô nhỏ này (hoặc bấm để chọn)'
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTarget({ kind: 'mini', slotId: weaponKey, miniIndex: mIdx });
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverId(miniDragKey);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === miniDragKey) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverId(null);
                    const payload = parseDragPayload(e);
                    if (payload) onDropMiniSlot(weaponKey, mIdx, payload);
                  }}
                >
                  {mini ? (
                    <img
                      src={mini.imageUrl}
                      alt={mini.skinName}
                      className="mini-sub-img"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <span className="mini-sub-plus">+</span>
                  )}

                  <button
                    type="button"
                    className="mini-sub-del"
                    data-export-hide="true"
                    title="Xóa ô nhỏ này"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMiniSlot(weaponKey, mIdx);
                    }}
                  >
                    <X size={9} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Hover Quick Actions (hidden during PNG export) */}
        <div className="slot-hover-actions" data-export-hide="true">
          <button
            type="button"
            className="slot-mini-btn add-mini"
            title="Add nhỏ: Thêm ô skin phụ ngay trong góc ô này (gọn ảnh)"
            onClick={(e) => {
              e.stopPropagation();
              onAddMiniSlot(weaponKey);
            }}
          >
            <CopyPlus size={12} />
          </button>
          <button
            type="button"
            className="slot-mini-btn add"
            title={`Thêm mục lớn ${displayLabel} ở bên dưới`}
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
    const isSecDragOver =
      dragOverId === `sec:${section.id}` || touchHoverTargetId === `sec:${section.id}`;
    const itemScale = section.itemScale ?? 100;
    const sectionRotation = section.rotation ?? 0;
    const rowHeight = section.rowHeight ?? 104;

    return (
      <div
        key={section.id}
        data-drop-target={`sec:${section.id}`}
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
            const isOver =
              dragOverId === targetKey || touchHoverTargetId === targetKey;
            const isSelected =
              selectedTarget?.kind === 'extra' &&
              selectedTarget.sectionId === section.id &&
              selectedTarget.slotIndex === idx;

            const finalScale = (assignment?.scale ?? itemScale) / 100;
            const finalRotation = assignment?.rotation ?? sectionRotation;

            return (
              <div
                key={idx}
                data-drop-target={targetKey}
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
                onTouchStart={(e) => {
                  if (assignment) {
                    onTouchStartItem(
                      e,
                      {
                        type: 'extra-move',
                        sectionId: section.id,
                        slotIndex: idx,
                        assignment,
                      },
                      assignment.skinName,
                      assignment.imageUrl
                    );
                  }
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
      <div
        ref={posterRef}
        className={`poster-root theme-${config.theme}`}
        style={dynamicThemeStyle}
      >
        {/* Decorative accents only for Shop themes */}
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
          {/* Exact 5-Column Full-Height Aligned Collection Frame */}
          <div className="collection-frame">
            <div className="collection-columns">
              {COLUMN_LAYOUT.map((col, colIdx) => (
                <div key={colIdx} className={`collection-col ${col.colClass}`}>
                  {col.groups.map((group) => (
                    <div
                      key={group.enTitle}
                      className="weapon-group"
                      style={{ flex: group.flexWeight }}
                    >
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
                  <div className="weapon-group" style={{ flex: 3.1 }}>
                    <div className="weapon-group-title">
                      {isGameTheme ? 'PLAYER CARDS' : 'THẺ NGƯỜI CHƠI'}
                    </div>
                    <div
                      data-drop-target="card"
                      className={`player-card-slot ${
                        dragOverId === 'player-card' || touchHoverTargetId === 'card'
                          ? 'drag-over'
                          : ''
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

                  <div className="weapon-group expr-group" style={{ flex: 1.9 }}>
                    <div className="weapon-group-title">
                      {isGameTheme ? 'EXPRESSIONS' : 'CẢM XÚC'}
                    </div>
                    <div className="expressions-wheel-wrap">
                      <div className="expressions-wheel">
                        {expressions.map((sp, i) => {
                          const key = `expr:${i}`;
                          return (
                            <div
                              key={i}
                              data-drop-target={key}
                              className={`expr-slot expr-pos-${i} ${
                                dragOverId === key || touchHoverTargetId === key
                                  ? 'drag-over'
                                  : ''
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
                </div>
              )}
            </div>
          </div>

          {/* Right Brand Sidebar ONLY for Shop themes */}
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
                    alt={activeAgent?.displayName || 'Agent'}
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

        {/* Extra Skins Showcase Sections */}
        {extraSections.length > 0 && (
          <div className="poster-extra-wrapper">
            {extraSections.map((sec) => renderExtraSection(sec))}
          </div>
        )}
      </div>

      {/* Add Extra Weapon Section Button */}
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
