import React from 'react';
import type { ReservationNature } from '../../types/domain';

export const RoomIllustration: React.FC<{ nature: ReservationNature }> = ({ nature }) => {
  switch (nature) {
    case 'revision_personnelle':
      return (
        <svg viewBox="0 0 220 120" fill="none" style={{ width: '100%', height: 112 }} aria-hidden="true">
          <rect x="28" y="76" width="164" height="8" rx="3" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
          <rect x="44" y="84" width="6" height="24" rx="2" fill="#27403A" />
          <rect x="170" y="84" width="6" height="24" rx="2" fill="#27403A" />
          {/* Desk lamp */}
          <path d="M56 76V44C56 36 62 32 70 32H82" stroke="#ECE7DB" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M76 32H94L98 42H72L76 32Z" fill="#E9B872" />
          <path d="M72 42L62 76H108L98 42H72Z" fill="rgba(233,184,114,0.12)" />
          {/* Open book */}
          <path d="M104 68C114 64 124 64 134 68V76H104V68Z" fill="#15211E" stroke="rgba(236,231,219,0.22)" />
          <path d="M134 68C144 64 154 64 164 68V76H134V68Z" fill="#15211E" stroke="rgba(236,231,219,0.22)" />
        </svg>
      );
    case 'tache_personnelle':
      return (
        <svg viewBox="0 0 220 120" fill="none" style={{ width: '100%', height: 112 }} aria-hidden="true">
          {/* Acoustic booth outline */}
          <rect x="48" y="16" width="124" height="92" rx="10" fill="#15211E" stroke="rgba(236,231,219,0.16)" />
          <rect x="64" y="70" width="92" height="7" rx="3" fill="#27403A" />
          {/* Laptop */}
          <rect x="88" y="42" width="44" height="26" rx="4" fill="#27403A" stroke="#E9B872" strokeWidth="1.3" />
          <line x1="82" y1="70" x2="138" y2="70" stroke="#ECE7DB" strokeWidth="1.4" strokeLinecap="round" />
          {/* Power socket detail */}
          <rect x="140" y="54" width="10" height="10" rx="2" stroke="rgba(236,231,219,0.28)" />
          <circle cx="145" cy="59" r="1.4" fill="#E9B872" />
        </svg>
      );
    case 'reunion_travail':
      return (
        <svg viewBox="0 0 220 120" fill="none" style={{ width: '100%', height: 112 }} aria-hidden="true">
          {/* Wall screen */}
          <rect x="74" y="16" width="72" height="36" rx="5" fill="#15211E" stroke="rgba(236,231,219,0.2)" />
          <line x1="86" y1="30" x2="118" y2="30" stroke="#E9B872" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="86" y1="38" x2="132" y2="38" stroke="rgba(236,231,219,0.25)" strokeWidth="1.5" strokeLinecap="round" />
          {/* Conference table */}
          <rect x="52" y="66" width="116" height="28" rx="14" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
          {/* Seats */}
          <circle cx="72" cy="58" r="5" fill="#15211E" stroke="rgba(236,231,219,0.28)" />
          <circle cx="110" cy="58" r="5" fill="#15211E" stroke="rgba(236,231,219,0.28)" />
          <circle cx="148" cy="58" r="5" fill="#15211E" stroke="rgba(236,231,219,0.28)" />
          <circle cx="72" cy="102" r="5" fill="#15211E" stroke="#E9B872" />
          <circle cx="110" cy="102" r="5" fill="#15211E" stroke="rgba(236,231,219,0.28)" />
          <circle cx="148" cy="102" r="5" fill="#15211E" stroke="rgba(236,231,219,0.28)" />
        </svg>
      );
    case 'formation_groupe':
      return (
        <svg viewBox="0 0 220 120" fill="none" style={{ width: '100%', height: 112 }} aria-hidden="true">
          {/* Board */}
          <rect x="58" y="14" width="104" height="32" rx="4" fill="#15211E" stroke="#E9B872" strokeWidth="1.2" />
          <line x1="72" y1="26" x2="128" y2="26" stroke="#ECE7DB" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="72" y1="34" x2="106" y2="34" stroke="rgba(236,231,219,0.28)" strokeWidth="1.4" strokeLinecap="round" />
          {/* Modular rows */}
          <rect x="44" y="60" width="56" height="12" rx="4" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
          <rect x="120" y="60" width="56" height="12" rx="4" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
          <rect x="44" y="84" width="56" height="12" rx="4" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
          <rect x="120" y="84" width="56" height="12" rx="4" fill="#27403A" stroke="rgba(236,231,219,0.16)" />
        </svg>
      );
  }
};
