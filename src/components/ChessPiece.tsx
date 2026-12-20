import { createContext, useContext } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { PieceStyleId } from '../types/chess';

const PieceStyleContext = createContext<PieceStyleId>('roman');

export function PieceStyleProvider({
  styleId,
  children,
}: {
  styleId: PieceStyleId;
  children: React.ReactNode;
}) {
  return (
    <PieceStyleContext.Provider value={styleId}>
      {children}
    </PieceStyleContext.Provider>
  );
}

interface ChessPieceProps {
  type: PieceSymbol;
  color: Color;
  pieceStyle?: PieceStyleId;
  className?: string;
}

interface StylePalette {
  fill: string;
  stroke: string;
  detailStroke: string;
  accentFill: string;
  ornament: string;
}

function getPalette(style: PieceStyleId, isWhite: boolean): StylePalette {
  switch (style) {
    case 'roman':
      return isWhite
        ? {
            fill: '#f7efd8',
            stroke: '#3a2d1b',
            detailStroke: '#8d6624',
            accentFill: '#e8d7ae',
            ornament: '#c89b3b',
          }
        : {
            fill: '#2b231d',
            stroke: '#120d0a',
            detailStroke: '#d6ae55',
            accentFill: '#44352a',
            ornament: '#d6ae55',
          };

    case 'timurid':
      return isWhite
        ? {
            fill: '#f8f5ec',
            stroke: '#182b3a',
            detailStroke: '#14877e',
            accentFill: '#d8ece9',
            ornament: '#c99a32',
          }
        : {
            fill: '#1e2534',
            stroke: '#0d121c',
            detailStroke: '#46cfc2',
            accentFill: '#2f3d56',
            ornament: '#e0b752',
          };

    case 'baroque':
      return isWhite
        ? {
            fill: '#fdf7ef',
            stroke: '#3c1f1a',
            detailStroke: '#a9583a',
            accentFill: '#f1dfd3',
            ornament: '#c87e52',
          }
        : {
            fill: '#2c1918',
            stroke: '#140909',
            detailStroke: '#e29e74',
            accentFill: '#492927',
            ornament: '#e8b384',
          };

    case 'crystal_ice':
      return isWhite
        ? {
            fill: '#e6f7ff',
            stroke: '#164e73',
            detailStroke: '#38bdf8',
            accentFill: '#bae6fd',
            ornament: '#7dd3fc',
          }
        : {
            fill: '#132a44',
            stroke: '#071322',
            detailStroke: '#7dd3fc',
            accentFill: '#1e4268',
            ornament: '#bae6fd',
          };

    case 'classic':
    default:
      return isWhite
        ? {
            fill: '#fbfaf5',
            stroke: '#23211e',
            detailStroke: '#23211e',
            accentFill: '#e5e0d0',
            ornament: '#23211e',
          }
        : {
            fill: '#252422',
            stroke: '#141311',
            detailStroke: '#d6d2c8',
            accentFill: '#3d3b37',
            ornament: '#d6d2c8',
          };
  }
}

export function ChessPiece({
  type,
  color,
  pieceStyle,
  className = 'w-full h-full',
}: ChessPieceProps) {
  const ctxStyle = useContext(PieceStyleContext);
  const style = pieceStyle ?? ctxStyle;
  const isWhite = color === 'w';
  const pal = getPalette(style, isWhite);

  if (style === 'classic') {
    return renderClassicPiece(type, isWhite, pal, className);
  }
  if (style === 'roman') {
    return renderRomanPiece(type, pal, className);
  }
  if (style === 'timurid') {
    return renderTimuridPiece(type, pal, className);
  }
  if (style === 'crystal_ice') {
    return renderCrystalIcePiece(type, isWhite, pal, className);
  }
  return renderBaroquePiece(type, pal, className);
}

function renderCrystalIcePiece(
  type: PieceSymbol,
  isWhite: boolean,
  p: StylePalette,
  className: string
) {
  const sheen = isWhite ? 'rgba(255,255,255,0.85)' : 'rgba(186,230,253,0.42)';
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M11 38.5 H34 L31.5 33 H13.5 Z" fill={p.accentFill} />
            <path d="M14.5 33 L18.5 19.5 L16 14 L22.5 8 L29 14 L26.5 19.5 L30.5 33 Z" />
          </g>
          <path d="M22.5 8 L22.5 33 M18.5 19.5 L26.5 19.5" stroke={p.detailStroke} strokeWidth="1.1" opacity="0.85" />
          <path d="M19.5 12.5 L22.5 9.5 L22.5 18 Z" fill={sheen} stroke="none" />
          <path d="M15 35.8 H30" stroke={p.ornament} strokeWidth="1.3" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 L34 35 H11 Z" fill={p.accentFill} />
            <path d="M12.5 35 L14 31 H31 L32.5 35 Z" />
            <path d="M14 31 V16 H31 V31 Z" />
            <path d="M11 14 L14 16 H31 L34 14 V8.5 H29 L27.5 11.5 H24.5 L22.5 8 L20.5 11.5 H17.5 L16 8.5 H11 Z" />
          </g>
          <path d="M22.5 16 V31 M14 23.5 L22.5 18 L31 23.5" stroke={p.detailStroke} strokeWidth="1.15" opacity="0.8" />
          <path d="M15.5 17.5 H21.5 V29.5 H15.5 Z" fill={sheen} opacity="0.55" stroke="none" />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M10.5 39 H35.5 L33.5 34.5 H12.5 Z" fill={p.accentFill} />
            <path d="M22.5 9 L31 12.5 L35.5 22 L34.5 34.5 H15 L17.5 27 L22 22.5 L15 26 L9.5 28.5 L7 25 L12.5 13 L15 7.5 L18 9.5 L21 6.5 Z" />
          </g>
          <path d="M22.5 9 L26.5 19 L34.5 34.5 M26.5 19 L17.5 27 M22.5 9 L17.5 18" stroke={p.detailStroke} strokeWidth="1.1" fill="none" />
          <path d="M15 11.5 L21.5 9.5 L20 17.5 Z" fill={sheen} opacity="0.7" stroke="none" />
          <circle cx="15.2" cy="14.6" r="1.25" fill={p.detailStroke} />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M10 38.5 H35 L33 34 H12 Z" fill={p.accentFill} />
            <path d="M15 34 L16 28.5 L13.5 21 L22.5 9.5 L31.5 21 L29 28.5 L30 34 Z" />
            <path d="M22.5 5.5 L25 8.5 L22.5 11.5 L20 8.5 Z" fill={p.ornament} />
          </g>
          <path d="M22.5 11.5 V34 M13.5 21 H31.5" stroke={p.detailStroke} strokeWidth="1.1" />
          <path d="M22.5 11.5 L16 21 H22.5 Z" fill={sheen} opacity="0.75" stroke="none" />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 L11 26.5 H34 L32.5 34.5 Z" />
            <path d="M11 26.5 L7 13 L15 22 L16.5 10 L21 21.5 L22.5 8 L24 21.5 L28.5 10 L30 22 L38 13 L34 26.5 Z" />
          </g>
          {[7, 16.5, 22.5, 28.5, 38].map((cx, i) => (
            <path
              key={cx}
              d={`M${cx} ${(i === 2 ? 5.2 : i === 1 || i === 3 ? 7.4 : 10.2)} L${cx + 1.8} ${(i === 2 ? 7.6 : i === 1 || i === 3 ? 9.8 : 12.6)} L${cx} ${(i === 2 ? 10 : i === 1 || i === 3 ? 12.2 : 15)} L${cx - 1.8} ${(i === 2 ? 7.6 : i === 1 || i === 3 ? 9.8 : 12.6)} Z`}
              fill={p.ornament}
              stroke={p.stroke}
              strokeWidth="0.9"
            />
          ))}
          <path d="M14 29 H31 M22.5 11 L22.5 34.5" stroke={p.detailStroke} strokeWidth="1.1" opacity="0.8" />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <path d="M22.5 4.2 L25 8 L22.5 11.8 L20 8 Z" fill={p.ornament} stroke={p.stroke} strokeWidth="1.15" />
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 L12.5 29 L7.5 23 L10 16.5 L17 16 L22.5 22 L28 16 L35 16.5 L37.5 23 L32.5 29 L32.5 34.5 Z" />
          </g>
          <path d="M22.5 22 V34.5 M10 23 H35 M12.5 31.5 H32.5" stroke={p.detailStroke} strokeWidth="1.15" />
          <path d="M10 16.5 L17 16 L22.5 22 L12.5 29 Z" fill={sheen} opacity="0.5" stroke="none" />
        </svg>
      );
  }
}

function renderRomanPiece(type: PieceSymbol, p: StylePalette, className: string) {
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Galea Crested Legionary Pawn */}
          <path
            d="M17.5 6.5 C20 4.5, 25 4.5, 27.5 6.5 L26 10.5 L19 10.5 Z"
            fill={p.ornament}
            stroke={p.stroke}
            strokeWidth="1.2"
          />
          <path
            d="M22.5 9.5 C19.2 9.5 17 12 17 15 C17 16.7 17.8 18 19 18.9 L16 29.5 L29 29.5 L26 18.9 C27.2 18 28 16.7 28 15 C28 12 25.8 9.5 22.5 9.5 Z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Roman fluted column stripes + stepped plinth */}
          <path d="M20.5 20.5 V28 M22.5 20 V28 M24.5 20.5 V28" stroke={p.detailStroke} strokeWidth="1.15" opacity="0.8" />
          <rect x="13" y="29.5" width="19" height="3.2" rx="1.2" fill={p.accentFill} stroke={p.stroke} strokeWidth="1.4" />
          <path d="M10.5 38.5 H34.5 L32.5 32.7 H12.5 Z" fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13 36 H32" stroke={p.ornament} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Temple Column & Battlement Rook */}
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 V35.5 H9.5 Z" fill={p.accentFill} />
            <path d="M12 35.5 L13.5 31.5 H31.5 L33 35.5 Z" />
            <path d="M14.5 31.5 V16.5 H30.5 V31.5 Z" />
            <path d="M11 14 L14.5 16.5 H30.5 L34 14 V8.5 H29.5 V11.2 H25 V8.5 H20 V11.2 H15.5 V8.5 H11 Z" />
          </g>
          {/* Fluted Doric grooves + gold Roman frieze */}
          <path d="M17.5 18 V30 M20.8 18 V30 M24.2 18 V30 M27.5 18 V30" stroke={p.detailStroke} strokeWidth="1.2" opacity="0.75" />
          <path d="M12.5 14 H32.5 M14 33.5 H31" stroke={p.ornament} strokeWidth="1.4" />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Warhorse with Armored Crest */}
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            <path d="M10.5 39 H35.5 L34 34.5 H12 Z" fill={p.accentFill} />
            <path d="M22.5 9.5 C32 10.5 36.5 18.5 35 34.5 H15 C15.5 27.5 24.5 28.5 22.5 17.5" />
            <path d="M23.5 17.5 C23 20.5 17.8 24.5 15.5 26 C12.8 27.8 12.2 29.8 10.2 29.2 C8.5 28.6 6.2 28.5 6.5 24.5 C6.8 21.5 12 13 12 13 C13 11 13.5 8 14.5 7 C16 6.5 17.5 9.2 17.5 9.2 L20 6.8 L22.5 9.5" />
          </g>
          {/* Roman mane plates & laurel collar */}
          <path d="M24 12 C28.5 14 31.5 18 32 24 M26 17 L30.5 18 M27 22 L32 23 M27 27 L32.5 28" stroke={p.ornament} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="15" cy="14.8" r="1.2" fill={p.ornament} />
          <path d="M13 36.8 H33" stroke={p.ornament} strokeWidth="1.35" />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Pontiff Mitre with Laurel Base */}
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M9.5 38.5 H35.5 L33.5 34 H11.5 Z" fill={p.accentFill} />
            <path d="M15 34 L16 29.5 H29 L30 34 Z" />
            <path d="M17 29.5 C13 24.5 13 15.5 22.5 10.5 C32 15.5 32 24.5 28 29.5 Z" />
            <circle cx="22.5" cy="7.8" r="2.4" fill={p.ornament} />
          </g>
          {/* Laurel diagonal & Roman diamond motif */}
          <path d="M19.5 19.5 L22.5 15 L25.5 19.5 L22.5 24 Z" fill="none" stroke={p.ornament} strokeWidth="1.35" />
          <path d="M16.5 29.5 H28.5 M13 36.2 H32" stroke={p.ornament} strokeWidth="1.35" />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Imperial Empress Crown */}
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 L34 34.5 H11 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 L11 26.5 H34 L32.5 34.5 Z" />
            <path d="M11 26.5 L7.5 13.5 L14.8 22.5 L16 10.5 L21 22 L22.5 9 L24 22 L29 10.5 L30.2 22.5 L37.5 13.5 L34 26.5 Z" />
          </g>
          {[7.5, 16, 22.5, 29, 37.5].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy={i === 2 ? 7.5 : i === 1 || i === 3 ? 9.5 : 12.2}
              r="2.1"
              fill={p.ornament}
              stroke={p.stroke}
              strokeWidth="1.1"
            />
          ))}
          <path d="M13 29.5 H32 M13 36.8 H32" stroke={p.ornament} strokeWidth="1.35" />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          {/* Roman Caesar Crown & Laurel Wreath */}
          <path d="M22.5 5 V12.5 M19 8.2 H26" stroke={p.ornament} strokeWidth="2.3" strokeLinecap="round" />
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 V29.5 C7 26.5 6.5 17.5 14 16.5 C18 16 21 19 22.5 22.5 C24 19 27 16 31 16.5 C38.5 17.5 38 26.5 32.5 29.5 V34.5 Z" />
            <path d="M19.5 18 C18.5 14 20.5 12 22.5 12 C24.5 12 26.5 14 25.5 18 L22.5 23.5 Z" />
          </g>
          {/* Laurel wreath arc */}
          <path d="M14 29.5 Q22.5 25.5 31 29.5 M13.5 33 Q22.5 30 31.5 33 M13 36.8 H32" stroke={p.ornament} strokeWidth="1.4" fill="none" />
        </svg>
      );
  }
}

function renderTimuridPiece(type: PieceSymbol, p: StylePalette, className: string) {
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M11 38.5 H34 L31.5 33 H13.5 Z" fill={p.accentFill} />
            <path d="M15 33 C15.5 27.5 17.5 23 19.5 19.5 C17 18 16.5 14 22.5 9.5 C28.5 14 28 18 25.5 19.5 C27.5 23 29.5 27.5 30 33 Z" />
          </g>
          <path d="M22.5 13 L25 16 L22.5 19 L20 16 Z" fill={p.detailStroke} />
          <path d="M16 29.5 H29 M14 35.8 H31" stroke={p.ornament} strokeWidth="1.35" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 V35.5 H9.5 Z" fill={p.accentFill} />
            <path d="M12.5 35.5 L14 31 H31 L32.5 35.5 Z" />
            <path d="M14 31 V16 H31 V31 Z" />
            <path d="M11 14 L14 16 H31 L34 14 V9 H29 V11.5 H25 V9 H20 V11.5 H16 V9 H11 Z" />
          </g>
          {/* Samarkand arched portal motif */}
          <path d="M19 31 V22.5 Q22.5 18 26 22.5 V31" fill={p.accentFill} stroke={p.detailStroke} strokeWidth="1.35" />
          <path d="M13 14.5 H32" stroke={p.ornament} strokeWidth="1.4" />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            <path d="M11 39 H35 L33.5 34.5 H12.5 Z" fill={p.accentFill} />
            <path d="M22.5 9.5 C31.5 11 36.5 18.5 35 34.5 H15 C16 27.5 24 28 22.5 17.5" />
            <path d="M23.5 17.5 C22.5 21 17 24.5 14.5 26 C11.8 27.8 8 29.5 7 26.5 C6 24 11.5 14 11.5 14 C13 11 13.5 8.5 14.8 7.2 L17.5 9.5 L20.5 7 L22.5 9.5" />
          </g>
          <path d="M21 28 L24 24.5 L27 28 L24 31.5 Z" fill={p.detailStroke} />
          <path d="M25 13 C29 15.5 32 20 32.5 26" stroke={p.ornament} strokeWidth="1.45" fill="none" />
          <circle cx="15" cy="14.5" r="1.2" fill={p.ornament} />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 38.5 H35 L33 34 H12 Z" fill={p.accentFill} />
            <path d="M16 34 C14.5 28.5 12 22 17 15.5 C19.5 12.2 22.5 10 22.5 10 C22.5 10 25.5 12.2 28 15.5 C33 22 30.5 28.5 29 34 Z" />
            <circle cx="22.5" cy="7.5" r="2.2" fill={p.ornament} />
          </g>
          {/* Girih diamond star */}
          <path d="M22.5 17 L26.5 22 L22.5 27 L18.5 22 Z" fill="none" stroke={p.detailStroke} strokeWidth="1.4" />
          <circle cx="22.5" cy="22" r="1.5" fill={p.ornament} />
          <path d="M13 36 H32" stroke={p.ornament} strokeWidth="1.35" />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 L11 26.5 H34 L32.5 34.5 Z" />
            <path d="M11 26.5 L8 14 L15.5 22 L22.5 9.5 L29.5 22 L37 14 L34 26.5 Z" />
          </g>
          <path d="M22.5 21 L25.5 24 L22.5 27 L19.5 24 Z" fill={p.detailStroke} />
          <circle cx="22.5" cy="7.5" r="2.2" fill={p.ornament} stroke={p.stroke} strokeWidth="1.1" />
          <circle cx="8" cy="12.5" r="2" fill={p.detailStroke} stroke={p.stroke} strokeWidth="1.1" />
          <circle cx="37" cy="12.5" r="2" fill={p.detailStroke} stroke={p.stroke} strokeWidth="1.1" />
          <path d="M13 30 H32" stroke={p.ornament} strokeWidth="1.3" />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <path d="M22.5 5.5 L24.5 9 L22.5 12.5 L20.5 9 Z" fill={p.ornament} stroke={p.stroke} strokeWidth="1.2" />
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 V29.5 C6.5 26 7 16.5 14.5 16.5 C19 16.5 21.5 20 22.5 23.5 C23.5 20 26 16.5 30.5 16.5 C38 16.5 38.5 26 32.5 29.5 V34.5 Z" />
          </g>
          <path d="M22.5 24 L25.5 27.5 L22.5 31 L19.5 27.5 Z" fill={p.detailStroke} />
          <path d="M13 36.8 H32" stroke={p.ornament} strokeWidth="1.4" />
        </svg>
      );
  }
}

function renderBaroquePiece(type: PieceSymbol, p: StylePalette, className: string) {
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10.5 38.5 H34.5 L32 33.5 H13 Z" fill={p.accentFill} />
            <path d="M14.5 33.5 C15 29 18 27.5 18.5 24 C18.8 21.5 16.5 20 17.5 17.5 C18.5 15 17.5 11.5 22.5 9 C27.5 11.5 26.5 15 27.5 17.5 C28.5 20 26.2 21.5 26.5 24 C27 27.5 30 29 30.5 33.5 Z" />
          </g>
          <path d="M17.5 18.5 Q22.5 20.5 27.5 18.5 M15.5 30.5 Q22.5 28.5 29.5 30.5" stroke={p.ornament} strokeWidth="1.35" fill="none" />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 V35 H9.5 Z" fill={p.accentFill} />
            <path d="M12.5 35 C13.5 31 15 29.5 15 24 C15 19.5 13 17 11.5 14.5 V9 H16 V11.5 H20.5 V9 H24.5 V11.5 H29 V9 H33.5 V14.5 C32 17 30 19.5 30 24 C30 29.5 31.5 31 32.5 35 Z" />
          </g>
          <path d="M16 18.5 Q22.5 21 29 18.5 M16 28.5 Q22.5 26 29 28.5" stroke={p.ornament} strokeWidth="1.35" fill="none" />
          <circle cx="22.5" cy="23.5" r="2" fill={p.ornament} />
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            <path d="M10.5 39 H35.5 L33.5 34.5 H12.5 Z" fill={p.accentFill} />
            <path d="M22 9.5 C31.5 10.5 37.5 18 36 34.5 H14.5 C15 27.5 24.5 29.5 22.5 18" />
            <path d="M23.5 18 C23.5 21 18 25 15.5 26.5 C12.5 28.5 12 31 10 30 C7.5 29 6 27 6.8 23.5 C7.5 20.5 12.5 13.5 12.5 13.5 C13 11 13.5 8 15 7 L18 9.5 L21 6.8 L22 9.5" />
          </g>
          <path d="M25.5 13.5 C29.5 16.5 31.5 22 30.5 29" stroke={p.ornament} strokeWidth="1.45" fill="none" />
          <circle cx="15" cy="14.8" r="1.2" fill={p.ornament} />
          <path d="M13 36.8 H33" stroke={p.ornament} strokeWidth="1.3" />
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M9.5 38.5 H35.5 L33 34 H12 Z" fill={p.accentFill} />
            <path d="M15 34 C16.5 30 17.5 28 16.5 26 C12 22.5 13 14.5 22.5 10 C32 14.5 33 22.5 28.5 26 C27.5 28 28.5 30 30 34 Z" />
            <circle cx="22.5" cy="7.5" r="2.5" fill={p.ornament} />
          </g>
          <path d="M17.5 22 C19.5 18 25.5 18 27.5 22 C25.5 25.5 19.5 25.5 17.5 22 Z" fill="none" stroke={p.ornament} strokeWidth="1.3" />
          <path d="M16 30 H29" stroke={p.ornament} strokeWidth="1.3" />
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.55" strokeLinejoin="round">
            <path d="M9.5 39 H35.5 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 C12 31 10 29 10 26.5 C17 24.5 28 24.5 35 26.5 C35 29 33 31 32.5 34.5 Z" />
            <path d="M10 26.5 L6.5 13.5 L14 23 L15 10 L20.5 22.5 L22.5 8.5 L24.5 22.5 L30 10 L31 23 L38.5 13.5 L35 26.5 Z" />
          </g>
          {[6.5, 15, 22.5, 30, 38.5].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy={i === 2 ? 7 : i === 1 || i === 3 ? 9 : 12}
              r="2.1"
              fill={p.ornament}
              stroke={p.stroke}
              strokeWidth="1.1"
            />
          ))}
          <path d="M13 30.5 Q22.5 28.5 32 30.5" stroke={p.ornament} strokeWidth="1.35" fill="none" />
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <path d="M22.5 5 V12 M19.5 8 H25.5" stroke={p.ornament} strokeWidth="2.2" strokeLinecap="round" />
          <g fill={p.fill} stroke={p.stroke} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M10 39 H35 L33.5 34.5 H11.5 Z" fill={p.accentFill} />
            <path d="M12.5 34.5 V29.5 C5 26 5.5 16.5 14 16 C19 15.8 21.5 20 22.5 23.5 C23.5 20 26 15.8 31 16 C39.5 16.5 40 26 32.5 29.5 V34.5 Z" />
            <circle cx="22.5" cy="14.5" r="3" fill={p.ornament} />
          </g>
          <path d="M13 31 Q22.5 28 32 31 M13 36.8 H32" stroke={p.ornament} strokeWidth="1.35" fill="none" />
        </svg>
      );
  }
}

function renderClassicPiece(
  type: PieceSymbol,
  isWhite: boolean,
  p: StylePalette,
  className: string
) {
  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <path
            d="M 22.5,9 C 19.5,9 17.5,11.2 17.5,14 C 17.5,15.6 18.2,17 19.3,17.9 C 16.5,19.3 15.2,22.2 15.8,25.2 C 16.1,26.8 17,28.1 18.2,29 C 14.8,30.5 12.2,33.8 11.5,37.5 L 33.5,37.5 C 32.8,33.8 30.2,30.5 26.8,29 C 28,28.1 28.9,26.8 29.2,25.2 C 29.8,22.2 28.5,19.3 25.7,17.9 C 26.8,17 27.5,15.6 27.5,14 C 27.5,11.2 25.5,9 22.5,9 z"
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 12.5,37.5 L 32.5,37.5"
            stroke={p.detailStroke}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity={isWhite ? 0.35 : 0.45}
          />
        </svg>
      );

    case 'r':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z" />
            <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z" fill={p.accentFill} />
            <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" />
            <path d="M 34,14 L 31,17 L 14,17 L 11,14" />
            <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" />
            <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" />
            <path d="M 11,14 L 34,14" stroke={p.detailStroke} strokeWidth="1.2" opacity={0.55} />
          </g>
        </svg>
      );

    case 'n':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" />
            <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" />
            <circle cx="15" cy="15.5" r="1.1" fill={p.detailStroke} stroke="none" />
            <path
              d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,39 L 35.75,39 C 36.25,29.06 35.25,23.01 33,18.75 C 30.75,14.49 28.25,13 24.55,10.4 z"
              fill={p.detailStroke}
              stroke="none"
              opacity={isWhite ? 0.16 : 0.45}
            />
          </g>
        </svg>
      );

    case 'b':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z" />
            <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path
              d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18"
              stroke={p.detailStroke}
              strokeWidth="1.35"
              fill="none"
              opacity={isWhite ? 0.75 : 0.85}
            />
          </g>
        </svg>
      );

    case 'q':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="14" cy="9" r="2.5" />
            <circle cx="22.5" cy="8" r="2.5" />
            <circle cx="31" cy="9" r="2.5" />
            <circle cx="39" cy="12" r="2.5" />
            <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z" />
            <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 10.5,36 10.5,36 C 9,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z" />
            <path
              d="M 11.5,30 C 15,29 30,29 33.5,30 M 12,33.5 C 18,32.5 27,32.5 33,33.5"
              stroke={p.detailStroke}
              strokeWidth="1.25"
              fill="none"
              opacity={isWhite ? 0.65 : 0.75}
            />
          </g>
        </svg>
      );

    case 'k':
      return (
        <svg viewBox="0 0 45 45" className={className} aria-hidden="true">
          <g
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M 22.5,11.63 L 22.5,6" stroke={p.stroke} strokeWidth="2" />
            <path d="M 20,8 L 25,8" stroke={p.stroke} strokeWidth="2" />
            <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" />
            <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z" />
            <path
              d="M 11.5,30 C 17,27 27,27 32.5,30 M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5 M 11.5,37 C 17,34 27,34 32.5,37"
              stroke={p.detailStroke}
              strokeWidth="1.25"
              fill="none"
              opacity={isWhite ? 0.65 : 0.75}
            />
          </g>
        </svg>
      );
  }
}
