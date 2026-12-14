// =============================================
// Deck Estimator — Route Loading Fallback
// =============================================

import React from 'react';
import { LoadingSpinner } from './LoadingSpinner';

export default function RouteLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '65vh',
        width: '100%',
        padding: '24px',
        boxSizing: 'border-box',
      }}
      role="status"
      aria-live="polite"
    >
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(90deg, #034EA2 0%, #E08131 50%, #034EA2 100%)',
          backgroundSize: '200% 100%',
          animation: 'drpBarSlide 1.2s linear infinite',
          zIndex: 99999,
        }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          padding: '28px 36px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
        }}
      >
        <LoadingSpinner size="lg" color="primary" />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0F172A' }}>
            Loading workspace...
          </div>
          <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
            Preparing Deck Restoration Plus tools
          </div>
        </div>
      </div>
      <style>{`
        @keyframes drpBarSlide {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}
