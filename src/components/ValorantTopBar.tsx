import React from 'react';

interface ValorantTopBarProps {
  vp: string;
  rp: string;
  kc: string;
  showTopStats: boolean;
}

export const ValorantTopBar: React.FC<ValorantTopBarProps> = ({
  vp,
  rp,
  kc,
  showTopStats,
}) => {
  return (
    <header className="val-ingame-bar">
      {/* Left: Authentic Slanted Red PLAY Ribbon */}
      <div className="val-play-block">
        <svg className="val-logo-svg" viewBox="0 0 32 28" fill="none" aria-hidden="true">
          <path
            d="M1 3.5L13.2 24.5H19.4L4.8 3.5H1Z"
            fill="#0f1520"
          />
          <path
            d="M1 3.5V14.2L10.4 24.5H16.2L1 3.5Z"
            fill="#0f1520"
          />
          <path
            d="M31 3.5V14.2L22.6 24.5H16.8L31 3.5Z"
            fill="#0f1520"
          />
        </svg>
        <span className="val-play-text">PLAY</span>
      </div>

      {/* Center-Left: In-Game Navigation Icons with Slanted Cream Active Collection Tab */}
      <div className="val-nav-strip">
        {/* Battlepass / Ticket */}
        <div className="val-nav-item" title="Battlepass">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M19.8 7.2L16.8 4.2C16.2 4.8 15.2 4.8 14.6 4.2L13.6 3.2L4.2 12.6L5.2 13.6C5.8 14.2 5.8 15.2 5.2 15.8L8.2 18.8C8.8 18.2 9.8 18.2 10.4 18.8L11.4 19.8L20.8 10.4L19.8 9.4C19.2 8.8 19.2 7.8 19.8 7.2ZM12.5 13.5L10.5 11.5L12.5 9.5L14.5 11.5L12.5 13.5Z" />
          </svg>
        </div>

        {/* Agents */}
        <div className="val-nav-item" title="Agents">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12 3L8.5 5.5L7.5 8.5H16.5L15.5 5.5L12 3ZM5 9.8L12 11.2L19 9.8L17.5 12.4H6.5L5 9.8ZM8.2 13.8H15.8L14.2 19.8L12 21L9.8 19.8L8.2 13.8Z" />
          </svg>
        </div>

        {/* Career / Medal */}
        <div className="val-nav-item" title="Career">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M7 3H11L12 7.5L13 3H17L15 10.5C15.8 11.4 16.3 12.6 16.3 14C16.3 16.4 14.4 18.3 12 18.3C9.6 18.3 7.7 16.4 7.7 14C7.7 12.6 8.2 11.4 9 10.5L7 3ZM12 11.7L10.8 14L12 16.3L13.2 14L12 11.7Z" />
          </svg>
        </div>

        {/* Premier / Chevrons */}
        <div className="val-nav-item" title="Premier">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12 4L6 9.5V12.5L12 7L18 12.5V9.5L12 4ZM12 9.5L6 15V18L12 12.5L18 18V15L12 9.5ZM12 15L8.5 18.2V20.5L12 17.3L15.5 20.5V18.2L12 15Z" />
          </svg>
        </div>

        {/* ACTIVE: Collection Slanted Off-White Parallelogram + Backpack */}
        <div className="val-nav-active-tab" title="Collection">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="#0f1520">
            <path d="M9.5 4H14.5C15.6 4 16.5 4.9 16.5 6V7H18C19.1 7 20 7.9 20 9V18.5C20 19.6 19.1 20.5 18 20.5H6C4.9 20.5 4 19.6 4 18.5V9C4 7.9 4.9 7 6 7H7.5V6C7.5 4.9 8.4 4 9.5 4ZM9.5 6V7H14.5V6H9.5ZM7.5 10.5V13.5H16.5V10.5H7.5ZM9.5 11.7H14.5V12.6H9.5V11.7Z" />
          </svg>
        </div>

        {/* Store / Cart */}
        <div className="val-nav-item" title="Store">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M3 4H6.2L8.4 14.2H17.8L20 7H7.5L8 9H17.2L16.1 12.2H9.9L7.7 2H3V4ZM9.5 16.2C8.4 16.2 7.5 17.1 7.5 18.2C7.5 19.3 8.4 20.2 9.5 20.2C10.6 20.2 11.5 19.3 11.5 18.2C11.5 17.1 10.6 16.2 9.5 16.2ZM16.8 16.2C15.7 16.2 14.8 17.1 14.8 18.2C14.8 19.3 15.7 20.2 16.8 20.2C17.9 20.2 18.8 19.3 18.8 18.2C18.8 17.1 17.9 16.2 16.8 16.2Z" />
          </svg>
        </div>
      </div>

      {/* Right: Alert Hex, Mail, VP, RP, KC, Settings Gear */}
      {showTopStats && (
        <div className="val-right-strip">
          {/* Orange Alert Hex */}
          <div className="val-alert-hex" title="Notifications">
            <svg viewBox="0 0 22 22" width="18" height="18">
              <polygon
                points="11,1.5 19.5,6.2 19.5,15.8 11,20.5 2.5,15.8 2.5,6.2"
                fill="#d96a26"
                stroke="#f59e0b"
                strokeWidth="1.2"
              />
              <rect x="10" y="6" width="2" height="6.2" fill="#0f1520" />
              <rect x="10" y="13.6" width="2" height="2" fill="#0f1520" />
            </svg>
          </div>

          {/* Mail Icon */}
          <div className="val-mail-icon" title="Messages">
            <svg viewBox="0 0 20 16" width="15" height="13" fill="#ece8e1">
              <path d="M1 2.2L10 9L19 2.2V14H1V2.2ZM2.5 1H17.5L10 6.8L2.5 1Z" />
            </svg>
          </div>

          {/* VP */}
          <div className="val-curr-item">
            <svg viewBox="0 0 24 24" width="19" height="19" className="val-curr-icon">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#9ca3af" strokeWidth="1.5" />
              <path d="M7.5 8.5L12 16L16.5 8.5H14.2L12 12.6L9.8 8.5H7.5Z" fill="#ece8e1" />
            </svg>
            <span className="val-curr-val">{vp || '0'}</span>
          </div>

          {/* RP */}
          <div className="val-curr-item">
            <svg viewBox="0 0 24 24" width="19" height="19" className="val-curr-icon">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#9ca3af" strokeWidth="1.5" />
              <text
                x="12"
                y="16"
                textAnchor="middle"
                fill="#ece8e1"
                fontSize="12"
                fontWeight="800"
                fontFamily="Inter, sans-serif"
              >
                R
              </text>
            </svg>
            <span className="val-curr-val">{rp || '0'}</span>
          </div>

          {/* Kingdom Credits (KC) */}
          <div className="val-curr-item kc">
            <svg viewBox="0 0 24 24" width="19" height="19" className="val-curr-icon">
              <rect
                x="5"
                y="5"
                width="14"
                height="14"
                rx="1.5"
                transform="rotate(45 12 12)"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="1.5"
              />
              <path d="M9.5 11.5L12 9L14.5 11.5L12 14L9.5 11.5Z" fill="#ece8e1" />
            </svg>
            <span className="val-curr-val kc">{kc || '0'}</span>
          </div>

          {/* Valorant Settings Gear */}
          <div className="val-gear-icon" title="Settings">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="#d6d3cb">
              <path d="M10.4 2H13.6L14.2 4.6C15 4.9 15.7 5.3 16.4 5.8L18.9 4.9L20.5 7.7L18.5 9.4C18.7 10.2 18.7 11.1 18.5 11.9L20.5 13.6L18.9 16.4L16.4 15.5C15.7 16 15 16.4 14.2 16.7L13.6 19.3H10.4L9.8 16.7C9 16.4 8.3 16 7.6 15.5L5.1 16.4L3.5 13.6L5.5 11.9C5.3 11.1 5.3 10.2 5.5 9.4L3.5 7.7L5.1 4.9L7.6 5.8C8.3 5.3 9 4.9 9.8 4.6L10.4 2ZM12 7.4L8.7 10.7L12 14L15.3 10.7L12 7.4Z" />
            </svg>
          </div>
        </div>
      )}
    </header>
  );
};
