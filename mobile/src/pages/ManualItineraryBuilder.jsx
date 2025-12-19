import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, MapPin, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTrip } from '../hooks/useTrip';
import PlaceSearchInput from '../components/PlaceSearchInput';
import ItineraryTimeline from '../components/ItineraryTimeline';
import MapLayerSwitcher from '../components/MapLayerSwitcher';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';

// Fix Leaflet icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconSize: [25, 41], iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

export default function ManualItineraryBuilder() {
    const { tripId } = useParams();
    const navigate = useNavigate();
    const { currentTrip, itineraries, fetchTrip, addToItinerary, deleteItinerary, calculateRoute } = useTrip();
    const [loading, setLoading] = useState(true);
    const [selectedDay, setSelectedDay] = useState(1);
    const [mapLayer, setMapLayer] = useState('street');
    const [calculating, setCalculating] = useState(false);

    useEffect(() => {
        fetchTrip(tripId).then(() => setLoading(false));
    }, [tripId]);

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!currentTrip) {
        return (
            <div className="h-screen flex items-center justify-center bg-gray-50">
                <p className="text-gray-500">Trip not found</p>
            </div>
        );
    }

    const days = [...new Set(itineraries.map(i => i.day_number))].sort((a, b) => a - b);
    const tripDays = currentTrip.start_date
        ? Math.floor((new Date(currentTrip.end_date) - new Date(currentTrip.start_date)) / (1000 * 60 * 60 * 24)) + 1
        : 1;

    const handleAddPlace = async (place) => {
        try {
            await addToItinerary({
                trip_id: tripId,
                place_id: place.id,
                place_name: place.name,
                place_address: place.address,
                lat: place.lat,
                lng: place.lng,
                day_number: selectedDay,
                order: itineraries.filter(i => i.day_number === selectedDay).length,
                time: '09:00',
                duration_minutes: 120
            });
        } catch (e) {
            alert('Failed to add place: ' + e.message);
        }
    };

    const handleCalculateRoute = async () => {
        if (itineraries.length < 2) {
            alert('Add at least 2 places to calculate route');
            return;
        }
        setCalculating(true);
        try {
            await calculateRoute(tripId);
            alert('Route calculated successfully!');
        } catch (e) {
            alert('Failed to calculate route: ' + e.message);
        } finally {
            setCalculating(false);
        }
    };

    const tileLayer = mapLayer === 'satellite'
        ? `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/{bbox}/600x400@2x?access_token=${process.env.REACT_APP_MAPBOX_TOKEN}`
        : mapLayer === 'outdoors'
        ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    return (
        <div className="h-screen flex flex-col bg-gray-50">
            {/* Header */}
            <div className="bg-white p-4 shadow-sm border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/trips')} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft size={20} className="text-gray-700" />
                    </button>
                    <h1 className="text-xl font-bold text-gray-900 truncate">{currentTrip.title}</h1>
                </div>
                <MapLayerSwitcher currentLayer={mapLayer} onLayerChange={setMapLayer} />
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Map Section */}
                <div className="flex-1 relative">
                    <MapContainer
                        center={[currentTrip.center_lat, currentTrip.center_lng]}
                        zoom={12}
                        zoomControl={false}
                        className="h-full w-full"
                    >
                        <TileLayer url={tileLayer} />
                        {itineraries.map((item) => (
                            <Marker
                                key={item.id}
                                position={[item.lat, item.lng]}
                                title={item.place_name}
                            />
                        ))}
                    </MapContainer>

                    {/* Floating Action Button */}
                    <button
                        onClick={handleCalculateRoute}
                        disabled={calculating || itineraries.length < 2}
                        className="absolute bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-xl hover:bg-blue-700 active:scale-95 transition-transform disabled:opacity-50 z-40"
                        title="Calculate route through all places"
                    >
                        {calculating ? (
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                        ) : (
                            <MapPin size={24} />
                        )}
                    </button>
                </div>

                {/* Sidebar - Itinerary List */}
                <div className="w-96 bg-white border-l border-gray-100 flex flex-col overflow-hidden">
                    {/* Search Bar */}
                    <div className="p-4 border-b border-gray-100">
                        <PlaceSearchInput
                            lat={currentTrip.center_lat}
                            lng={currentTrip.center_lng}
                            onSelect={handleAddPlace}
                            placeholder="Search & add places..."
                        />
                    </div>

                    {/* Day Selector */}
                    <div className="p-4 border-b border-gray-100 flex gap-2 overflow-x-auto">
                        {Array.from({ length: tripDays }, (_, i) => i + 1).map(day => (
                            <button
                                key={day}
                                onClick={() => setSelectedDay(day)}
                                className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all
                                    ${selectedDay === day
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                            >
                                Day {day}
                            </button>
                        ))}
                    </div>

                    {/* Timeline */}
                    <div className="flex-1 overflow-y-auto p-4">
                        <ItineraryTimeline
                            itineraries={itineraries}
                            selectedDay={selectedDay}
                            onDelete={deleteItinerary}
                            onEdit={() => {}} // TODO: Implement edit
                        />
                    </div>

                    {/* Action Button */}
                    <div className="p-4 border-t border-gray-100">
                        <button
                            onClick={() => navigate(`/trip-details/${tripId}`)}
                            className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 active:scale-95 transition-transform"
                        >
                            ✅ Finish & View
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
