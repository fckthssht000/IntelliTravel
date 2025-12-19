<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class RouteService
{
    protected $osrmUrl = 'https://router.project-osrm.org/route/v1';

    /**
     * Calculate multi-stop route
     * $waypoints = [[lat, lng], [lat, lng], ...]
     * $profile = 'car', 'bike', 'foot'
     */
    public function calculateRoute($waypoints, $profile = 'car', $alternatives = true)
    {
        try {
            if (count($waypoints) < 2) {
                throw new \Exception("Need at least 2 waypoints");
            }

            // Format: lng,lat;lng,lat;lng,lat...
            $coords = implode(';', array_map(fn($w) => "{$w},{$w}", $waypoints));
            
            $url = "{$this->osrmUrl}/{$profile}/{$coords}";
            
            $response = Http::get($url, [
                'overview' => 'full',
                'geometries' => 'geojson',
                'steps' => 'true',
                'annotations' => 'speed,maxspeed,duration,distance'
            ]);

            if ($response->failed()) {
                throw new \Exception("OSRM API Error");
            }

            $data = $response->json();
            if ($data['code'] !== 'Ok') {
                throw new \Exception($data['message'] ?? 'Route calculation failed');
            }

            return [
                'routes' => array_map(function($route) {
                    return [
                        'geometry' => $route['geometry'],
                        'distance' => $route['distance'],
                        'duration' => $route['duration'],
                        'legs' => $route['legs'],
                    ];
                }, $data['routes'] ?? []),
                'waypoints' => $data['waypoints'] ?? []
            ];

        } catch (\Exception $e) {
            Log::error("Route Service Error: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Get multiple route options (fastest, shortest, scenic-like)
     * In OSRM, we can use different profiles
     */
    public function getRouteAlternatives($waypoints)
    {
        $alternatives = [];

        // Fastest (car)
        $fastest = $this->calculateRoute($waypoints, 'car');
        if ($fastest) {
            $alternatives['fastest'] = array_merge($fastest['routes'] ?? [], ['label' => 'Fastest']);
        }

        // Shortest (bike - often shorter but takes longer)
        $shortest = $this->calculateRoute($waypoints, 'bike');
        if ($shortest) {
            $alternatives['shortest'] = array_merge($shortest['routes'] ?? [], ['label' => 'Shortest']);
        }

        // Scenic (walk - slowest but sees more)
        $scenic = $this->calculateRoute($waypoints, 'foot');
        if ($scenic) {
            $alternatives['scenic'] = array_merge($scenic['routes'] ?? [], ['label' => 'Scenic (Walking)']);
        }

        return $alternatives;
    }

    /**
     * Extract speed limits and restrictions from route
     */
    public function getSpeedLimits($route)
    {
        $speedInfo = [];
        
        if (isset($route['legs'])) {
            foreach ($route['legs'] as $leg) {
                if (isset($leg['steps'])) {
                    foreach ($leg['steps'] as $step) {
                        $speedInfo[] = [
                            'name' => $step['name'] ?? 'Unknown Road',
                            'distance' => $step['distance'],
                            'duration' => $step['duration'],
                            'max_speed' => $step['maneuver']['max_speed'] ?? null,
                        ];
                    }
                }
            }
        }

        return $speedInfo;
    }
}
