import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for default Leaflet marker assets in Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG Markers
const createSvgIcon = (color, innerSvg) => {
  return L.divIcon({
    html: `
      <div class="relative flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-lg" style="background-color: ${color}">
        ${innerSvg}
        <span class="absolute inline-flex h-full w-full rounded-full bg-current opacity-25 animate-ping -z-10" style="color: ${color}"></span>
      </div>
    `,
    className: 'custom-leaflet-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
};

const donorIcon = createSvgIcon('#059669', '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>');
const ngoIcon = createSvgIcon('#4f46e5', '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>');
const driverIcon = createSvgIcon('#d97706', '<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10M21 16v-4a1 1 0 00-1-1h-7m8 5H3"/></svg>');

// View Changer Helper
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);
  return null;
}

export default function LeafletMap({ 
  pickupCoords, 
  dropCoords, 
  driverCoords,
  routePath = [], 
  zoom = 13,
  height = '350px'
}) {
  // Determine standard default center: Bengaluru city coordinates
  const defaultCenter = [12.9715987, 77.5945627];
  
  // Choose center point dynamically based on available props
  let mapCenter = defaultCenter;
  if (pickupCoords) {
    mapCenter = [pickupCoords.latitude, pickupCoords.longitude];
  } else if (dropCoords) {
    mapCenter = [dropCoords.latitude, dropCoords.longitude];
  }

  // Format routing path coordinates array for react-leaflet Polyline
  const polylinePositions = routePath.map(pt => [pt.latitude, pt.longitude]);

  return (
    <div style={{ height }} className="w-full relative rounded-xl overflow-hidden border border-brand-border shadow-inner">
      <MapContainer 
        center={mapCenter} 
        zoom={zoom} 
        scrollWheelZoom={true}
      >
        <ChangeView center={mapCenter} zoom={zoom} />
        
        {/* OpenStreetMap dark-adjusted tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Pickup (Donor) Marker */}
        {pickupCoords && (
          <Marker 
            position={[pickupCoords.latitude, pickupCoords.longitude]} 
            icon={donorIcon}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-semibold text-brand-emerald">Donation Pickup Point</p>
                <p className="text-gray-300 mt-1">{pickupCoords.address || 'Donor address'}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Dropoff (NGO or Customer) Marker */}
        {dropCoords && (
          <Marker 
            position={[dropCoords.latitude, dropCoords.longitude]} 
            icon={ngoIcon}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-semibold text-brand-indigo">Redistribution Destination</p>
                <p className="text-gray-300 mt-1">{dropCoords.address || 'Receiver address'}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Driver Position Marker (Optional overlay) */}
        {driverCoords && (
          <Marker 
            position={[driverCoords.latitude, driverCoords.longitude]} 
            icon={driverIcon}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-semibold text-brand-amber">Delivery Agent</p>
                <p className="text-gray-300">En route to location</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Routing Route Overlay */}
        {polylinePositions.length > 0 && (
          <Polyline 
            positions={polylinePositions} 
            pathOptions={{ 
              color: '#4f46e5', 
              weight: 5, 
              opacity: 0.8,
              dashArray: '5, 10'
            }} 
          />
        )}
      </MapContainer>
    </div>
  );
}
