import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, Sliders } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTrip } from '../hooks/useTrip';

export default function TripCreatePage() {
    const navigate = useNavigate();
    const { createTrip } = useTrip();
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState(null); // 'manual' or 'automatic'

    const [formData, setFormData] = useState({
        title: '',
        destination: 'Baguio, Benguet', // Default
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        transitType: 'car',
    });

    const handleCreateTrip = async () => {
        if (!formData.title.trim()) {
            alert('Please enter a trip title');
            return;
        }

        setLoading(true);
        try {
            const tripData = {
                title: formData.title,
                destination: formData.destination,
                trip_type: mode,
                transit_type: formData.transitType,
                start_date: formData.startDate,
                end_date: formData.endDate,
                center_lat: 16.4023, // Default Baguio
                center_lng: 120.5960,
                description: `${mode === 'manual' ? 'Manually' : 'Automatically'} planned trip`
            };

            const trip = await createTrip(tripData);

            if (mode === 'manual') {
                navigate(`/trip-builder/${trip.id}`);
            } else {
                navigate(`/trip-generator/${trip.id}`);
            }
        } catch (e) {
            alert('Failed to create trip: ' + e.message);
        } finally {
            setLoading(false);
        }
    };

    if (!mode) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md"
                >
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Plan Your Trip</h1>
                        <p className="text-gray-600">Choose how you want to build your itinerary</p>
                    </div>

                    <div className="space-y-4">
                        {/* Manual Mode */}
                        <button
                            onClick={() => setMode('manual')}
                            className="w-full bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all active:scale-95 border-2 border-transparent hover:border-blue-400"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                    <Sliders size={24} className="text-blue-600" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900">Manual Builder</h2>
                            </div>
                            <p className="text-gray-600 text-left text-sm">
                                Search and add places yourself. Build your own itinerary step by step.
                            </p>
                            <div className="mt-3 text-xs text-gray-500 text-left">
                                ✓ Full control over places and order
                                <br />
                                ✓ Customize timing and notes
                            </div>
                        </button>

                        {/* Automatic Mode */}
                        <button
                            onClick={() => setMode('automatic')}
                            className="w-full bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all active:scale-95 border-2 border-transparent hover:border-indigo-400"
                        >
                            <div className="flex items-center gap-4 mb-3">
                                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                                    <Zap size={24} className="text-indigo-600" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-900">AI Generator</h2>
                            </div>
                            <p className="text-gray-600 text-left text-sm">
                                AI learns from your preferences and creates a personalized itinerary.
                            </p>
                            <div className="mt-3 text-xs text-gray-500 text-left">
                                ✓ Based on your past trips
                                <br />
                                ✓ Smart recommendations included
                            </div>
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white p-4 shadow-sm border-b border-gray-100 flex items-center gap-3">
                <button onClick={() => setMode(null)} className="p-2 hover:bg-gray-100 rounded-full">
                    <ArrowLeft size={20} className="text-gray-700" />
                </button>
                <h1 className="text-xl font-bold text-gray-900">
                    {mode === 'manual' ? 'Manual Builder' : 'AI Generator'}
                </h1>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4 max-w-md mx-auto">
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Trip Title</label>
                    <input
                        type="text"
                        placeholder="e.g., Baguio Weekend Adventure"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Destination</label>
                    <input
                        type="text"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.destination}
                        onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">Start Date</label>
                        <input
                            type="date"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">End Date</label>
                        <input
                            type="date"
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={formData.endDate}
                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Transit Type</label>
                    <div className="grid grid-cols-2 gap-3">
                        {['car', 'bike', 'walk', 'bus'].map(type => (
                            <button
                                key={type}
                                onClick={() => setFormData({ ...formData, transitType: type })}
                                className={`py-2 px-4 rounded-lg font-semibold text-sm transition-all
                                    ${formData.transitType === type
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                            >
                                {type === 'car' ? '🚗 Car' : type === 'bike' ? '🚴 Bike' : type === 'walk' ? '🚶 Walk' : '🚌 Bus'}
                            </button>
                        ))}
                    </div>
                </div>

                <button
                    onClick={handleCreateTrip}
                    disabled={loading}
                    className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-blue-700 active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Creating...
                        </>
                    ) : (
                        <>
                            {mode === 'manual' ? '📍 Start Building' : '⚡ Generate Itinerary'}
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
