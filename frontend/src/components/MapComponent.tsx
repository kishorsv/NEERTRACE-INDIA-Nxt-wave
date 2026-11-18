import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { WaterPoint, MYSURU_PILOT_CONFIG } from '@neertrace/shared';

interface MapComponentProps {
  waterPoints: WaterPoint[];
  selectedPoint: WaterPoint | null;
  onSelectPoint: (point: WaterPoint) => void;
  height?: string;
  zoom?: number;
}

export const MapComponent: React.FC<MapComponentProps> = ({
  waterPoints,
  selectedPoint,
  onSelectPoint,
  height = '500px',
  zoom = 13
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<{ [id: string]: maplibregl.Marker }>({});

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Initialize MapLibre GL instance
    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: [
              'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
            ],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors'
          }
        },
        layers: [
          {
            id: 'osm-layer',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19
          }
        ]
      },
      center: [MYSURU_PILOT_CONFIG.centerLng, MYSURU_PILOT_CONFIG.centerLat],
      zoom
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Update markers when waterPoints change
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    waterPoints.forEach(point => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-110 transition-transform';

      let bg = '#10B981'; // Operational green
      if (point.status === 'DEGRADED') bg = '#F59E0B'; // Amber
      if (point.status === 'UNAVAILABLE') bg = '#EF4444'; // Red
      if (point.status === 'MAINTENANCE') bg = '#8B5CF6'; // Purple

      el.innerHTML = `
        <div style="background-color: ${bg}; width: 28px; height: 28px; border-radius: 50%; border: 3px solid #0B132B; box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold; font-size: 11px;">
          ${point.reliabilityScore}
        </div>
      `;

      el.addEventListener('click', () => {
        onSelectPoint(point);
      });

      const popup = new maplibregl.Popup({ offset: 25, closeButton: false }).setHTML(`
        <div style="font-family: Inter, sans-serif; min-width: 180px;">
          <div style="font-size: 10px; color: #00B4D8; font-weight: bold; text-transform: uppercase;">${point.uniqueCode}</div>
          <div style="font-size: 13px; font-weight: bold; color: #fff; margin: 2px 0;">${point.name}</div>
          <div style="font-size: 11px; color: #94A3B8; margin-bottom: 6px;">Ward ${point.location.wardNumber || 'General'} • ${point.location.address || 'Mysuru'}</div>
          <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #1C2541; padding-top: 6px;">
            <span style="font-size: 11px; font-weight: bold; color: ${bg};">${point.status}</span>
            <span style="font-size: 11px; font-family: monospace; font-weight: bold; color: #fff;">${point.reliabilityScore}/100</span>
          </div>
        </div>
      `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([point.location.longitude, point.location.latitude])
        .setPopup(popup)
        .addTo(map.current!);

      markersRef.current[point.id] = marker;
    });
  }, [waterPoints]);

  // Pan to selected point
  useEffect(() => {
    if (!map.current || !selectedPoint) return;
    map.current.flyTo({
      center: [selectedPoint.location.longitude, selectedPoint.location.latitude],
      zoom: 15,
      essential: true
    });

    const marker = markersRef.current[selectedPoint.id];
    if (marker && !marker.getPopup().isOpen()) {
      marker.togglePopup();
    }
  }, [selectedPoint]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-navy-700 shadow-xl" style={{ height }}>
      <div ref={mapContainer} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 z-10 bg-navy-950/90 border border-navy-700/80 rounded-xl p-2.5 shadow-lg backdrop-blur-md flex items-center gap-3 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
          <span className="text-slate-300">Operational</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm" />
          <span className="text-slate-300">Degraded</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm" />
          <span className="text-slate-300">Unavailable</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-sm" />
          <span className="text-slate-300">Maintenance</span>
        </div>
      </div>
    </div>
  );
};
