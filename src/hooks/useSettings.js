import { useEffect, useState } from 'react';
import { fetchSettings } from '../services/settingsService';

let cached = null;
let pending = null;

export function useSettings() {
  const [settings, setSettings] = useState(cached);

  useEffect(() => {
    if (cached) { setSettings(cached); return; }
    if (!pending) {
      pending = fetchSettings()
        .then(s => { cached = s; pending = null; return s; })
        .catch(() => { pending = null; return null; });
    }
    pending.then(s => { if (s) setSettings(s); });
  }, []);

  return settings;
}

export function invalidateSettingsCache() {
  cached = null;
  pending = null;
}
