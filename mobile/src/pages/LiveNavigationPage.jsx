import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Navigation, Phone, Volume2, VolumeX, MapPin, Clock, AlertCircle } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { useTrip } from '../hooks/useTrip';

// Fix Leaflet icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

function LiveMapController({ currentPos }) {
    const map = useMap();
    useEffect(() => {
        if (currentPos) {
            map.flyTo(currentPos, 16, { animate: true, duration: 1 });
        }
    }, [currentPos, map]);
    return null;
}

export default function LiveNavigationPage() {
    const { tripId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { currentTrip, itineraries } = useTrip();

    const [userPos, setUserPos] = useState(null);
    const [loading, setLoading] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [nextDirection, setNextDirection] = useState(null);
    const [distanceToNext, setDistanceToNext] = useState(null);
    const [timeToNext, setTimeToNext] = useState(null);
    const geoWatchId = useRef(null);

    // Start live location tracking
    useEffect(() => {
        if (!navigator.geolocation) {
            alert('Geolocation not supported');
            return;
        }

        setLoading(false);

        // Watch position continuously
        geoWatchId.current = navigator.geolocation.watchPosition(
            (position) => {
                const newPos = [position.coords.latitude, position.coords.longitude];
                setUserPos(newPos);
                updateNavigation(newPos);
            },
            (error) => {
                console.error('Geolocation error:', error);
                alert('Could not access your location');
            },
            {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 5000
            }
        );

        return () => {
            if (geoWatchId.current) {
                navigator.geolocation.clearWatch(geoWatchId.current);
            }
        };
    }, []);

    const updateNavigation = (currentPos) => {
        if (!itineraries.length) return;

        // Find closest destination
        let closestItem = null;
        let minDistance = Infinity;

        itineraries.forEach(item => {
            // Simple distance calculation (Haversine)
            const dx = item.lat - currentPos[0];
            const dy = item.lng - currentPos[1];
            const distance = Math.sqrt(dx * dx + dy * dy) * 111; // Rough conversion to km

            if (distance < minDistance) {
                minDistance = distance;
                closestItem = item;
            }
        });

        if (closestItem && minDistance < 5) {
            setDistanceToNext((minDistance * 111).toFixed(1)); // Convert to km
            setNextDirection(closestItem.place_name);
            setTimeToNext(Math.round((minDistance * 111) / 50)); // Estimate 50 km/h average
        }
    };

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Navigation className="animate-pulse mx-auto mb-4 text-blue-600"
