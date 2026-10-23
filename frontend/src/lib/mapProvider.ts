export interface MapLocationInput {
  name: string;
  addressText?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface MapProviderLinks {
  providerLabel: string;
  viewMapUrl: string | null;
  directionsUrl: string | null;
  embedIframeUrl: string | null;
  hasCoordinates: boolean;
}

const CONFIGURED_PROVIDER = import.meta.env.VITE_MAP_PROVIDER || 'osm';
const CUSTOM_URL_TEMPLATE = import.meta.env.VITE_CUSTOM_MAP_URL_TEMPLATE || '';

/**
 * Pluggable Map & Navigation Provider Abstraction.
 * Defaults to free OpenStreetMap embed + external navigation links with zero API keys required.
 * Never fabricates coordinates, travel times, or live traffic data.
 */
export function buildMapLinks(loc: MapLocationInput): MapProviderLinks {
  const hasCoords =
    typeof loc.latitude === 'number' &&
    !Number.isNaN(loc.latitude) &&
    typeof loc.longitude === 'number' &&
    !Number.isNaN(loc.longitude);

  if (hasCoords) {
    const lat = Number(loc.latitude).toFixed(6);
    const lon = Number(loc.longitude).toFixed(6);
    const delta = 0.008;
    const bbox = `${(Number(lon) - delta).toFixed(6)}%2C${(Number(lat) - delta).toFixed(6)}%2C${(
      Number(lon) + delta
    ).toFixed(6)}%2C${(Number(lat) + delta).toFixed(6)}`;

    const customOrOsmView =
      CONFIGURED_PROVIDER === 'custom_tile' && CUSTOM_URL_TEMPLATE
        ? CUSTOM_URL_TEMPLATE.replace('{lat}', lat).replace('{lon}', lon)
        : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;

    return {
      providerLabel: CONFIGURED_PROVIDER === 'custom_tile' ? 'Configured Map Provider' : 'OpenStreetMap',
      viewMapUrl: customOrOsmView,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`,
      embedIframeUrl: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`,
      hasCoordinates: true,
    };
  }

  const queryText = [loc.name, loc.addressText].filter(Boolean).join(', ').trim();
  if (!queryText) {
    return {
      providerLabel: 'OpenStreetMap',
      viewMapUrl: null,
      directionsUrl: null,
      embedIframeUrl: null,
      hasCoordinates: false,
    };
  }

  const encoded = encodeURIComponent(queryText);
  return {
    providerLabel: 'External Map Search',
    viewMapUrl: `https://www.openstreetmap.org/search?query=${encoded}`,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    embedIframeUrl: null,
    hasCoordinates: false,
  };
}
