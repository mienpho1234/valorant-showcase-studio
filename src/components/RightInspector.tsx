import React, { useRef } from 'react';
import {
  Flame,
  Moon,
  Upload,
  RotateCcw,
  Sparkles,
  Plus,
  Trash2,
  Sliders,
  LayoutGrid,
} from 'lucide-react';
import {
  ProjectState,
  ShopConfig,
  SkinItem,
  SlotAssignment,
  ThemeId,
  ValorantCatalog,
} from '../types';
import { SelectedTarget } from './ShowcasePoster';

interface RightInspectorProps {
  state: ProjectState;
  catalog: ValorantCatalog | null;
  selectedTarget: SelectedTarget | null;
  computedSummary: string;
  onUpdateConfig: (patch: Partial<ShopConfig>) => void;
  onSwitchTheme: (theme: ThemeId) => void;
  onChangeSlotChroma: (
    target: SelectedTarget,
    chromaUuid: string,
    imageUrl: string
  ) => void;
  onToggleSlotHighlight: (target: SelectedTarget) => void;
  onClearTarget: (target: SelectedTarget) => void;
  onAddExtraSectionForTarget: (weaponKey: string, label: string) => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  state,
  catalog,
  selectedTarget,
  computedSummary,
  onUpdateConfig,
  onSwitchTheme,
  onChangeSlotChroma,
  onToggleSlotHighlight,
  onClearTarget,
  onAddExtraSectionForTarget,
}) => {
  const qrInputRef = useRef<HTMLInputElement>(null);
  const charInputRef = useRef<HTMLInputElement>(null);
  const { config } = state;

  // Resolve currently selected assignment
  let selectedAssignment: SlotAssignment | null = null;
  let selectedTitle = '';

  if (selectedTarget?.kind === 'main' && selectedTarget.slotId) {
    selectedAssignment = state.slots[selectedTarget.slotId] || null;
    selectedTitle = selectedTarget.slotId.toUpperCase();
  } else if (
    selectedTarget?.kind === 'extra' &&
    selectedTarget.sectionId !== undefined &&
    selectedTarget.slotIndex !== undefined
  ) {
    const sec = state.extraSections.find((s) => s.id === selectedTarget.sectionId);
    selectedAssignment = sec?.slots[selectedTarget.slotIndex] || null;
    selectedTitle = `${sec?.title || 'EXTRA'} #${selectedTarget.slotIndex + 1}`;
  }

  const matchedSkin: SkinItem | undefined =
    selectedAssignment && catalog
      ? catalog.skins.find((s) => s.uuid === selectedAssignment?.skinUuid)
      : undefined;

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'qrImageUrl' | 'customCharacterUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateConfig({ [field]: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <aside className="right-panel">
      {/* Selected Slot Inspector (appears at top when a slot is selected) */}
      {selectedTarget && (
        <div className="inspector-card selected-slot-card">
          <div className="inspector-section-title">
            <Sparkles size={14} />
            <span>Ô đang chọn: {selectedTitle}</span>
          </div>

          {selectedAssignment ? (
            <>
              <div className="selected-skin-preview">
                <img
                  src={selectedAssignment.imageUrl}
                  alt={selectedAssignment.skinName}
                />
                <div>
                  <div className="selected-skin-name">
                    {selectedAssignment.skinName}
                  </div>
                  <div className="selected-skin-weapon">
                    {selectedAssignment.weaponName}
                  </div>
                </div>
              </div>

              {/* Chroma Picker */}
              {matchedSkin && matchedSkin.chromas.length > 1 && (
                <div className="chroma-section">
                  <label className="field-label">Chọn biến thể màu (Chroma)</label>
                  <div className="chroma-list">
                    {matchedSkin.chromas.map((ch, idx) => {
                      const isActive =
                        selectedAssignment?.chromaUuid === ch.uuid ||
                        (!selectedAssignment?.chromaUuid && idx === 0);
                      return (
                        <button
                          key={ch.uuid}
                          type="button"
                          className={`chroma-btn ${isActive ? 'active' : ''}`}
                          title={ch.displayName}
                          onClick={() =>
                            onChangeSlotChroma(selectedTarget, ch.uuid, ch.imageUrl)
                          }
                        >
                          {ch.swatch ? (
                            <img src={ch.swatch} alt={ch.displayName} />
                          ) : (
                            <span>M{idx + 1}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="slot-inspector-actions">
                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={selectedAssignment.highlighted}
                    onChange={() => onToggleSlotHighlight(selectedTarget)}
                  />
                  <span>Viền phát sáng nổi bật</span>
                </label>

                <div className="btn-row">
                  <button
                    type="button"
                    className="btn-secondary small"
                    onClick={() =>
                      onAddExtraSectionForTarget(
                        selectedAssignment!.weaponKey,
                        selectedAssignment!.weaponName
                      )
                    }
                  >
                    <Plus size={13} /> Thêm mục dưới
                  </button>
                  <button
                    type="button"
                    className="btn-danger small"
                    onClick={() => onClearTarget(selectedTarget)}
                  >
                    <Trash2 size={13} /> Về Random
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="empty-inspector-hint">
              Ô này đang để <strong>Random</strong>. Hãy kéo thả skin từ thư viện bên trái
              (hoặc bấm vào 1 skin ở cột trái để lắp ngay vào ô này).
            </div>
          )}
        </div>
      )}

      {/* Theme Switcher: Raze Dead Mail vs Fade Drop Mail */}
      <div className="inspector-card">
        <div className="inspector-section-title">
          <Sliders size={14} />
          <span>Khung & Tình trạng Acc</span>
        </div>

        <div className="theme-switcher">
          <button
            type="button"
            className={`theme-btn raze ${config.theme === 'raze' ? 'active' : ''}`}
            onClick={() => onSwitchTheme('raze')}
          >
            <Flame size={15} />
            <div>
              <strong>Dead Mail</strong>
              <span>Khung Cam • Raze</span>
            </div>
          </button>

          <button
            type="button"
            className={`theme-btn fade ${config.theme === 'fade' ? 'active' : ''}`}
            onClick={() => onSwitchTheme('fade')}
          >
            <Moon size={15} />
            <div>
              <strong>Drop Mail</strong>
              <span>Khung Đen • Fade</span>
            </div>
          </button>
        </div>

        <div className="field-group">
          <label className="field-label">Dòng trạng thái (góc phải)</label>
          <textarea
            rows={2}
            value={config.statusTitle}
            onChange={(e) => onUpdateConfig({ statusTitle: e.target.value })}
            placeholder="ACC DEAD MAIL"
          />
        </div>
      </div>

      {/* Shop & Acc Info */}
      <div className="inspector-card">
        <div className="inspector-section-title">
          <LayoutGrid size={14} />
          <span>Thông tin Shop & Giá bán</span>
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label">Tên Shop</label>
            <input
              type="text"
              value={config.shopName}
              onChange={(e) => onUpdateConfig({ shopName: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Mã số (Ms)</label>
            <input
              type="text"
              value={config.msCode}
              onChange={(e) => onUpdateConfig({ msCode: e.target.value })}
              placeholder="508"
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Dòng phụ (góc trên phải)</label>
          <input
            type="text"
            value={config.tagline}
            onChange={(e) => onUpdateConfig({ tagline: e.target.value })}
          />
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label">Giá bán (PRICE)</label>
            <input
              type="text"
              value={config.price}
              onChange={(e) => onUpdateConfig({ price: e.target.value })}
              placeholder="650.000"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Giá gốc (gạch ngang)</label>
            <input
              type="text"
              value={config.originalPrice}
              onChange={(e) => onUpdateConfig({ originalPrice: e.target.value })}
              placeholder="1.250.000"
            />
          </div>
        </div>

        <div className="field-row-2">
          <div className="field-group">
            <label className="field-label">Region</label>
            <input
              type="text"
              value={config.region}
              onChange={(e) => onUpdateConfig({ region: e.target.value })}
              placeholder="VNM"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Số Battlepass (BTP)</label>
            <input
              type="number"
              min={0}
              max={99}
              value={config.btpCount}
              onChange={(e) =>
                onUpdateConfig({ btpCount: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field-label-between">
            <label className="field-label">Tổng quan đồ giá trị</label>
            <label className="mini-check">
              <input
                type="checkbox"
                checked={config.autoSummary}
                onChange={(e) => onUpdateConfig({ autoSummary: e.target.checked })}
              />
              <span>Tự đếm</span>
            </label>
          </div>
          <input
            type="text"
            value={config.autoSummary ? computedSummary : config.summaryText}
            disabled={config.autoSummary}
            onChange={(e) => onUpdateConfig({ summaryText: e.target.value })}
          />
        </div>
      </div>

      {/* Media & Display Options */}
      <div className="inspector-card">
        <div className="inspector-section-title">
          <Upload size={14} />
          <span>QR Zalo, Nhân vật & Hiển thị</span>
        </div>

        <div className="upload-row">
          <input
            ref={qrInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => handleFileUpload(e, 'qrImageUrl')}
          />
          <button
            type="button"
            className="btn-secondary small full"
            onClick={() => qrInputRef.current?.click()}
          >
            <Upload size={13} /> Đổi ảnh QR Zalo
          </button>
          <button
            type="button"
            className="btn-icon"
            title="Khôi phục QR Zalo mặc định"
            onClick={() => onUpdateConfig({ qrImageUrl: '/zalo-qr.png' })}
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <div className="upload-row">
          <input
            ref={charInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => handleFileUpload(e, 'customCharacterUrl')}
          />
          <button
            type="button"
            className="btn-secondary small full"
            onClick={() => charInputRef.current?.click()}
          >
            <Upload size={13} /> Tải ảnh nhân vật riêng
          </button>
          {config.customCharacterUrl && (
            <button
              type="button"
              className="btn-icon"
              title="Dùng lại Raze/Fade mặc định"
              onClick={() => onUpdateConfig({ customCharacterUrl: '' })}
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>

        <div className="toggle-list">
          <label className="toggle-row">
            <input
              type="checkbox"
              checked={config.emptySlotMode === 'random'}
              onChange={(e) =>
                onUpdateConfig({
                  emptySlotMode: e.target.checked ? 'random' : 'silhouette',
                })
              }
            />
            <span>Ô trống hiển thị icon Random</span>
          </label>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={config.showBannerPanel}
              onChange={(e) =>
                onUpdateConfig({ showBannerPanel: e.target.checked })
              }
            />
            <span>Hiện cột Banner & Expressions</span>
          </label>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={config.showTopStats}
              onChange={(e) => onUpdateConfig({ showTopStats: e.target.checked })}
            />
            <span>Hiện thanh VP / RP / Level</span>
          </label>
        </div>

        {config.showTopStats && (
          <div className="stats-inputs">
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Tên Acc</label>
                <input
                  type="text"
                  value={config.accountName}
                  onChange={(e) => onUpdateConfig({ accountName: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Level</label>
                <input
                  type="text"
                  value={config.level}
                  onChange={(e) => onUpdateConfig({ level: e.target.value })}
                />
              </div>
            </div>
            <div className="field-row-3">
              <div className="field-group">
                <label className="field-label">VP</label>
                <input
                  type="text"
                  value={config.vp}
                  onChange={(e) => onUpdateConfig({ vp: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">RP</label>
                <input
                  type="text"
                  value={config.rp}
                  onChange={(e) => onUpdateConfig({ rp: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">KC</label>
                <input
                  type="text"
                  value={config.kc}
                  onChange={(e) => onUpdateConfig({ kc: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
