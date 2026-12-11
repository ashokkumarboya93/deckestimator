// =============================================
// Deck Estimator — Application Contact Channels Store & Hook
// =============================================
// Syncs admin-tuned contact numbers, WhatsApp, email, address, and hours
// across Customer Portal, Contractor Portal, Footers, and Support Hubs.

import { useState, useEffect } from 'react';

export const DEFAULT_CONTACT_CHANNELS = {
  supportPhone: '(609) 268-3436',
  tollFreePhone: '(866) 440-DECK / (866) 440-3325',
  whatsappNumber: '(609) 351-6117',
  supportEmail: 'support@deckestimatorplus.com',
  businessAddress: '152 Indian Mills Road, Unit #B, Shamong, NJ 08088',
  operatingHours: 'Mon-Fri, 8:00 AM - 5:00 PM ET',
  companyName: 'Deck Restoration Plus',
  brandTagline: 'Commercial & Residential Exterior Wood Restoration Specialists',
};

const STORAGE_KEY = 'deck_contact_channels';
const UPDATE_EVENT = 'deck_contact_channels_updated';

const LEGACY_REPLACEMENTS = {
  supportPhone: ['(856) 666-8888', '856-666-8888'],
  tollFreePhone: ['(866) 440-DECK'],
  whatsappNumber: ['+1 (856) 555-0199', '(856) 555-0199'],
  supportEmail: ['support@deckestimator.com', 'info@deckrestorationplus.com'],
  businessAddress: ['1452 Boardwalk Ave, Cherry Hill, NJ 08002'],
  operatingHours: ['Mon - Fri: 8:00 AM - 6:00 PM EST, Sat: 9:00 AM - 2:00 PM EST', 'Mon - Fri: 8:00 AM - 6:00 PM EST'],
};

function sanitizeChannels(raw = {}) {
  const merged = { ...DEFAULT_CONTACT_CHANNELS, ...raw };
  Object.entries(LEGACY_REPLACEMENTS).forEach(([key, legacyList]) => {
    if (typeof merged[key] === 'string' && legacyList.includes(merged[key].trim())) {
      merged[key] = DEFAULT_CONTACT_CHANNELS[key];
    }
  });
  return merged;
}

export function getCachedContactChannels() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return sanitizeChannels(JSON.parse(raw));
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_CONTACT_CHANNELS;
}

export function saveContactChannelsLocally(channels) {
  try {
    const merged = sanitizeChannels(channels);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT, { detail: merged }));
  } catch {
    // Ignore storage quota
  }
}

export function useContactChannels() {
  const [channels, setChannels] = useState(getCachedContactChannels);

  useEffect(() => {
    // 1. Fetch latest public settings from server
    let mounted = true;
    fetch('/api/v1/settings/public', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!mounted || !data?.success) return;
        const serverChannels = data.channels || {};
        const merged = { ...getCachedContactChannels(), ...serverChannels };
        saveContactChannelsLocally(merged);
        setChannels(merged);
      })
      .catch(() => {
        // Keep cached/default channels on network failure
      });

    // 2. Listen to real-time custom events from admin saves
    const handleUpdate = (e) => {
      if (e.detail) {
        setChannels({ ...DEFAULT_CONTACT_CHANNELS, ...e.detail });
      }
    };

    window.addEventListener(UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setChannels(JSON.parse(e.newValue));
        } catch {}
      }
    });

    return () => {
      mounted = false;
      window.removeEventListener(UPDATE_EVENT, handleUpdate);
    };
  }, []);

  return channels;
}

