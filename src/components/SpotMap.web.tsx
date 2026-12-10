import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';

import { STATUS_META } from '../lib/types';
import { colors } from '../theme';
import type { SpotMapProps } from './SpotMap.types';

export function SpotMap({ spots, selectedId, onSelect, user, focus, route, onMoveEnd }: SpotMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const extras = useRef<L.LayerGroup | null>(null);
  const cb = useRef({ onSelect, onMoveEnd });
  cb.current = { onSelect, onMoveEnd };
  const [zoom, setZoom] = useState(11);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false, attributionControl: true, preferCanvas: true }).setView([40.7306, -73.9352], 11);
    // Free OpenStreetMap tiles (CARTO's free basemaps now need an API key).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(m);
    L.control.zoom({ position: 'bottomright' }).addTo(m);
    m.on('zoomend', () => setZoom(m.getZoom()));
    m.on('moveend', () => {
      const c = m.getCenter();
      cb.current.onMoveEnd?.({ lat: c.lat, lng: c.lng });
    });
    layer.current = L.layerGroup().addTo(m);
    extras.current = L.layerGroup().addTo(m);
    map.current = m;
    setTimeout(() => m.invalidateSize(), 100);
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    // Thousands of spots: keep dots small when zoomed out so the city stays readable.
    const small = zoom < 13;
    for (const s of spots) {
      const sel = s.id === selectedId;
      const unknown = s.status === 'unknown';
      const marker = L.circleMarker([s.lat, s.lng], {
        radius: sel ? 11 : unknown ? (small ? 3 : 5.5) : small ? 5 : 8,
        color: unknown && !sel ? colors.ink : '#fff',
        weight: sel ? 3 : small ? 1 : 2,
        fillColor: unknown ? '#FFFFFF' : STATUS_META[s.status].color,
        fillOpacity: 1,
      });
      marker.bindTooltip(s.name, { direction: 'top', offset: [0, -8] });
      marker.on('click', () => cb.current.onSelect?.(s.id));
      marker.addTo(g);
      if (sel) marker.bringToFront();
    }
  }, [spots, selectedId, zoom < 13]);

  useEffect(() => {
    const g = extras.current;
    if (!g) return;
    g.clearLayers();
    if (user) {
      L.circleMarker([user.lat, user.lng], { radius: 8, color: '#fff', weight: 3, fillColor: colors.blue, fillOpacity: 1 }).addTo(g);
    }
    if (route && route.stops.length) {
      const pts = [route.start, ...route.stops].map((p) => [p.lat, p.lng] as [number, number]);
      L.polyline(pts, { color: colors.blue, weight: 4, dashArray: '8 8' }).addTo(g);
      route.stops.forEach((p, i) => {
        L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            className: '',
            html: `<div style="background:${colors.ink};color:#fff;border:2px solid #fff;border-radius:14px;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font:800 13px system-ui">${i + 1}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
        }).addTo(g);
      });
      map.current?.fitBounds(L.latLngBounds(pts), { padding: [60, 60] });
    }
  }, [user, route]);

  useEffect(() => {
    if (focus && map.current) map.current.flyTo([focus.center.lat, focus.center.lng], focus.zoom, { duration: 0.6 });
  }, [focus?.key]);

  return <div ref={el} style={{ position: 'absolute', inset: 0, zIndex: 0, isolation: 'isolate', background: '#EDE6D8' }} />;
}
