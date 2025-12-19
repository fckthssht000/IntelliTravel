<?php

namespace App\Http\Controllers;

use App\Models\Itinerary;
use App\Models\Trip;
use App\Services\WeatherService;
use App\Services\PlaceSearchService;
use App\Services\RouteService;
use Illuminate\Http\Request;

class ItineraryController extends Controller
{
    protected $weatherService;
    protected $placeSearchService;
    protected $routeService;

    public function __construct(
        WeatherService $weatherService,
        PlaceSearchService $placeSearchService,
        RouteService $routeService
    ) {
        $this->weatherService = $weatherService;
        $this->placeSearchService = $placeSearchService;
        $this->routeService = $routeService;
    }

    // Add place to itinerary
    public function store(Request $request)
    {
        $request->validate([
            'trip_id' => 'required|exists:trips,id',
            'place_id' => 'required',
            'place_name' => 'required',
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
            'day_number' => 'required|integer|min:1',
            'order' => 'required|integer|min:0',
            'time' => 'nullable|date_format:H:i',
            'duration_minutes' => 'nullable|integer',
        ]);

        $trip = Trip::findOrFail($request->trip_id);
        $this->authorize('update', $trip);

        // Get weather for this location
        $weather = $this->weatherService->getWeather($request->lat, $request->lng);

        // Find nearby gas stations
        $gasStations = $this->placeSearchService->findGasStations($request->lat, $request->lng);

        $itinerary = Itinerary::create([
            'trip_id' => $request->trip_id,
            'user_id' => $request->user()->id,
            'place_id' => $request->place_id,
            'place_name' => $request->place_name,
            'place_address' => $request->place_address ?? null,
            'lat' => $request->lat,
            'lng' => $request->lng,
            'day_number' => $request->day_number,
            'order' => $request->order,
            'time' => $request->time,
            'duration_minutes' => $request->duration_minutes ?? 120,
            'weather_summary' => $weather['summary'] ?? null,
            'weather_icon' => $weather['icon'] ?? null,
            'nearby_gas_stations' => $gasStations,
        ]);

        return response()->json($itinerary, 201);
    }

    // Update itinerary item
    public function update(Request $request, $id)
    {
        $itinerary = Itinerary::findOrFail($id);
        $this->authorize('update', $itinerary->trip);

        $itinerary->update($request->all());
        return response()->json($itinerary);
    }

    // Delete itinerary item
    public function destroy($id)
    {
        $itinerary = Itinerary::findOrFail($id);
        $this->authorize('delete', $itinerary->trip);
        $itinerary->delete();
        return response()->json(['message' => 'Deleted']);
    }

    // Get itineraries for a trip
    public function byTrip($tripId)
    {
        $itineraries = Itinerary::where('trip_id', $tripId)
            ->orderBy('day_number')
            ->orderBy('order')
            ->get();
        return response()->json($itineraries);
    }

    // Calculate route for all itinerary items
    public function calculateRoute($tripId)
    {
        $trip = Trip::findOrFail($tripId);
        $itineraries = $trip->itineraries()->orderBy('day_number')->orderBy('order')->get();

        if ($itineraries->count() < 2) {
            return response()->json(['error' => 'Need at least 2 locations'], 400);
        }

        // Extract waypoints
        $waypoints = $itineraries->map(fn($i) => [$i->lat, $i->lng])->toArray();

        // Get route alternatives
        $routeService = new RouteService();
        $alternatives = $routeService->getRouteAlternatives($waypoints);

        if (empty($alternatives)) {
            return response()->json(['error' => 'Could not calculate route'], 400);
        }

        // Update trip with primary route
        $primaryRoute = reset($alternatives);
        $trip->update([
            'route_data' => json_encode($primaryRoute['geometry'] ?? null)
        ]);

        // Update each itinerary with distance and time from previous
        $legs = $primaryRoute['legs'] ?? [];
        foreach ($legs as $index => $leg) {
            if ($index + 1 < $itineraries->count()) {
                $itineraries[$index + 1]->update([
                    'distance_from_previous' => $leg['distance'] / 1000, // Convert to km
                    'drive_time_from_previous' => intval($leg['duration'] / 60), // Convert to minutes
                ]);
            }
        }

        return response()->json([
            'trip' => $trip,
            'itineraries' => $itineraries,
            'alternatives' => $alternatives
        ]);
    }

    // Get route details (speed limits, turns, etc)
    public function routeDetails($tripId)
    {
        $trip = Trip::findOrFail($tripId);
        $itineraries = $trip->itineraries()->orderBy('day_number')->orderBy('order')->get();

        if ($itineraries->count() < 2) {
            return response()->json(['error' => 'Need at least 2 locations'], 400);
        }

        $waypoints = $itineraries->map(fn($i) => [$i->lat, $i->lng])->toArray();

        $routeService = new RouteService();
        $route = $routeService->calculateRoute($waypoints, $trip->transit_type ?? 'car');

        if (!$route) {
            return response()->json(['error' => 'Could not calculate route'], 400);
        }

        $speedInfo = $routeService->getSpeedLimits($route['routes'][0] ?? []);

        return response()->json([
            'route' => $route['routes'][0] ?? null,
            'speed_limits' => $speedInfo,
            'total_distance' => $route['routes'][0]['distance'] / 1000 ?? 0,
            'total_duration' => $route['routes'][0]['duration'] / 60 ?? 0,
        ]);
    }

    // Search places for adding to itinerary
    public function searchPlaces(Request $request)
    {
        $request->validate([
            'query' => 'required|string|min:2',
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);

        $places = $this->placeSearchService->searchPlaces(
            $request->query,
            $request->lat,
            $request->lng,
            $request->radius ?? 10000
        );

        return response()->json($places);
    }

    // Get suggestions between two waypoints
    public function suggestPlaces(Request $request)
    {
        $request->validate([
            'from_lat' => 'required|numeric',
            'from_lng' => 'required|numeric',
            'to_lat' => 'required|numeric',
            'to_lng' => 'required|numeric',
        ]);

        // Calculate midpoint
        $midLat = ($request->from_lat + $request->to_lat) / 2;
        $midLng = ($request->from_lng + $request->to_lng) / 2;

        // Suggest restaurants, hotels, gas stations
        $suggestions = $this->placeSearchService->searchNearby(
            $midLat,
            $midLng,
            ['restaurant', 'hotel', 'cafe', 'fuel']
        );

        return response()->json($suggestions);
    }
}
