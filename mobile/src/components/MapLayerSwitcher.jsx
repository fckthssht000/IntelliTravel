import { useState } from 'react';
import { Layers } from 'lucide-react';

export default function MapLayerSwitcher({ currentLayer, onLayerChange }) {
    const [showMenu, setShowMenu] = useState(false);

    const layers = [
        { id: 'street', label: 'Street', icon: '🗺️' },
        { id: 'satellite', label: 'Satellite', icon: '🛰️' },
        { id: 'outdoors', label: 'Outdoors', icon: '🏔️' },
    ];

    return (
        <div className="relative">
            <button
                onClick={() => setShowMenu(!showMenu)}
                className="bg-white p-3 rounded-full shadow-lg hover:shadow-xl transition-shadow active:scale-95"
                title="Change map layer"
            >
                <Layers size={20} className="text-gray-700" />
            </button>

            {showMenu && (
                <div className="absolute bottom-14 left-0 bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 z-50">
                    {layers.map(layer => (
                        <button
                            key={layer.id}
                            onClick={() => {
                                onLayerChange(layer.id);
                                setShowMenu(false);
                            }}
                            className={`w-full px-6 py-3 text-left flex items-center gap-3 transition-colors border-b last:border-0
                                ${currentLayer === layer.id 
                                    ? 'bg-blue-50 text-blue-600' 
                                    : 'hover:bg-gray-50 text-gray-700'}`}
                        >
                            <span className="text-lg">{layer.icon}</span>
                            <span className="font-semibold text-sm">{layer.label}</span>
                            {currentLayer === layer.id && (
                                <span className="ml-auto text-blue-600">✓</span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
