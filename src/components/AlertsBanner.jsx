import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { API_BASE_URL } from '../services/api';

const AlertsBanner = () => {
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    const source = new EventSource(`${API_BASE_URL}/reports/stream`);
    source.onmessage = event => setAlert(JSON.parse(event.data));
    return () => source.close();
  }, []);

  if (!alert) return null;
  return (
    <div role="alert" className="fixed top-20 right-4 z-50 flex items-center gap-3 bg-red-50 border border-red-300 text-red-800 rounded-lg shadow-lg px-4 py-3">
      <AlertTriangle className="h-5 w-5" />
      <span>New {alert.incidentType.replace(/-/g, ' ')} report just came in. Stay alert.</span>
      <button onClick={() => setAlert(null)} aria-label="Dismiss alert"><X className="h-4 w-4" /></button>
    </div>
  );
};

export default AlertsBanner;
