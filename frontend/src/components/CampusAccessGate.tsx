import { useState, useEffect, ReactNode } from 'react';
import { MapPin, Wifi, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Button } from './Button';

// Marian College Kuttikkanam coordinates
const KUTTIKANAM_LAT = 9.5892;
const KUTTIKANAM_LNG = 76.9708;
const MAX_RADIUS_KM = 3;

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function CampusAccessGate({ children }: { children: ReactNode }) {
  const [verified, setVerified] = useState<boolean>(() => {
    return sessionStorage.getItem('campus_verified') === 'true';
  });
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (verified) {
      sessionStorage.setItem('campus_verified', 'true');
    }
  }, [verified]);

  const verifyLocation = () => {
    setError('');
    setChecking(true);

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setChecking(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = getDistanceKm(
          pos.coords.latitude,
          pos.coords.longitude,
          KUTTIKANAM_LAT,
          KUTTIKANAM_LNG
        );
        if (dist <= MAX_RADIUS_KM) {
          sessionStorage.setItem('campus_verified', 'true');
          setVerified(true);
        } else {
          setError(
            `Access restricted to Kuttikkanam / College & Hostel Wi-Fi (you appear to be ${dist.toFixed(1)} km away).`
          );
        }
        setChecking(false);
      },
      () => {
        setError(
          'Location permission is required to verify you are in Kuttikkanam or on campus.'
        );
        setChecking(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (verified) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-slate-900 to-navy-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full glass-card p-8 text-center space-y-6">
        <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Campus Access Verification</h1>
          <p className="text-slate-400 text-sm">
            CampusVerse is exclusively for students in <strong className="text-slate-200">Kuttikkanam</strong> or connected to <strong className="text-slate-200">College / Hostel Wi-Fi</strong>.
          </p>
        </div>

        <div className="flex items-center justify-center gap-6 text-xs text-slate-400 py-2 border-y border-slate-800">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-purple-400" /> Kuttikkanam Area
          </span>
          <span className="flex items-center gap-1.5">
            <Wifi className="w-4 h-4 text-blue-400" /> Campus / Hostel Wi-Fi
          </span>
        </div>

        {error && (
          <div className="flex items-start gap-2 text-left bg-red-500/10 border border-red-500/30 text-red-300 text-xs p-3 rounded-xl">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Button
          onClick={verifyLocation}
          disabled={checking}
          className="w-full"
          size="lg"
        >
          {checking ? 'Verifying Location...' : 'Verify Campus Location'}
        </Button>

        <p className="text-xs text-slate-500">
          No email, name, or location history is ever stored.
        </p>
      </div>
    </div>
  );
}
