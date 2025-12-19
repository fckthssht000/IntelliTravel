<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PlaceSearchService
{
    protected $geoapifyKey;
    protected $phLatMin, $phLatMax, $phLngMin, $phLngMax;

    public function __construct()
    {
        $this->geoapifyKey = env('GEOAPIFY_KEY');
        $this->phLatMin = env('PH_LAT_MIN', 4.5);
        $this->phLatMax = env('PH_LAT_MAX', 21.5);
        $this->phLngMin = env('PH_LNG_MIN', 116.0);
        $this->phLngMax = env('PH_LNG_MAX', 127.0);
    }

    /**
     * Search for ANY place (no category restriction)
     * Useful for itinerary builder where user searches freely
     */
    public function searchPlaces($query, $lat, $lng, $radiusMeters = 10000)
    {
        try {
            // Verify location is in Philippines
            if (!$this->isInPhilippines($lat, $lng)) {
                return [];
            }

            $response = Http::withoutVerifying()->get('https://api.geoapify.com/v2/places', [
                'text' => $query,
                'filter' => "circle:{$lng},{$lat},{$radiusMeters}",
                'limit' => 50,
                'apiKey' => $this->geoapifyKey,
            ]);

            if ($response->failed()) {
                throw new \Exception("Geoapify API Error");
            }

            $features = $response->json()['features'] ?? [];

            return array_map(fn($f) => $this->formatPlace($f), $features);
        } catch (\Exception $e) {
            Log::error("Place Search Error: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Search nearby places of specific types
     * Used for suggestions between waypoints
     */
    public function searchNearby($lat, $lng, $types = ['restaurant', 'hotel', 'fuel'], $radiusMeters = 5000)
    {
        try {
            if (!$this->isInPhilippines($lat, $lng)) {
                return [];
            }

            $categories = implode(',', $types);
            
            $response = Http::withoutVerifying()->get('https://api.geoapify.com/v2/places', [
                'categories' => $categories,
                'filter' => "circle:{$lng},{$lat},{$radiusMeters}",
                'limit' => 20,
                'apiKey' => $this->geoapifyKey,
            ]);

            if ($response->failed()) {
                return [];
            }

            $features = $response->json()['features'] ?? [];

            return array_map(fn($f) => $this->formatPlace($f), $features);
        } catch (\Exception $e) {
            Log::error("Nearby Search Error: " . $e->getMessage());
            return [];
        }
    }

    /**
     * Find gas stations along a route
     */
    public function findGasStations($lat, $lng, $radiusMeters = 3000)
    {
        return $this->searchNearby($lat, $lng, ['fuel'], $radiusMeters);
    }

    /**
     * Format Geoapify response
     */
    private function formatPlace($feature)
    {
        $props = $feature['properties'];
        return [
            'id' => $props['place_id'] ?? uniqid(),
            'name' => $props['name'] ?? 'Unnamed Place',
            'lat' => $feature['geometry']['coordinates'][1],
            'lng' => $feature['geometry']['coordinates'][0],
            'address' => $props['formatted'] ?? '',
            'category' => explode('.', $props['categories'][0] ?? 'unknown')[0],
            'rating' => null,
            'reviews' => 0,
            'source' => 'geoapify'
        ];
    }

    /**
     * Verify location is within Philippines
     */
    private function isInPhilippines($lat, $lng)
    {
        return $lat >= $this->phLatMin && $lat <= $this->phLatMax &&
               $lng >= $this->phLngMin && $lng <= $this->phLngMax;
    }
}
