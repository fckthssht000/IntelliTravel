<?php

namespace App\Http\Controllers;

use App\Models\Trip;
use App\Models\UserPreference;
use App\Services\RecommendationEngine;
use Illuminate\Http\Request;

class TripController extends Controller
{
    protected $recommendationEngine;

    public function __construct(RecommendationEngine $recommendationEngine)
    {
        $this->recommendationEngine = $recommendationEngine;
    }

    // Get all user trips
    public function index(Request $request)
    {
        return $request->user()->trips()
            ->withCount('itineraries')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    // Get single trip with itinerary
    public function show($id)
    {
        $trip = Trip::with('itineraries')->findOrFail($id);
        return response()->json($trip);
    }

    // Create new trip (manual or auto)
    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string',
            'destination' => 'required|string',
            'trip_type' => 'required|in:manual,automatic',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'transit_type' => 'required|in:car,bike,walk,bus',
            'center_lat' => 'required|numeric',
            'center_lng' => 'required|numeric',
        ]);

        $days = $request->start_date->diffInDays($request->end_date ?? $request->start_date) + 1;

        $trip = Trip::create([
            'user_id' => $request->user()->id,
            'title' => $request->title,
            'destination' => $request->destination,
            'trip_type' => $request->trip_type,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date ?? $request->start_date,
            'transit_type' => $request->transit_type,
            'center_lat' => $request->center_lat,
            'center_lng' => $request->center_lng,
            'description' => $request->description ?? null,
        ]);

        // If automatic, generate itinerary
        if ($request->trip_type === 'automatic') {
            $itineraryItems = $this->recommendationEngine->generateAutoItinerary(
                $request->user()->id,
                $request->destination,
                $days,
                $request->center_lat,
                $request->center_lng
            );

            // We'll populate these in a separate endpoint after getting place data
            // For now, just mark that it needs population
        }

        return response()->json($trip, 201);
    }

    // Update trip
    public function update(Request $request, $id)
    {
        $trip = Trip::findOrFail($id);
        $this->authorize('update', $trip);

        $trip->update($request->all());
        return response()->json($trip);
    }

    // Delete trip
    public function destroy($id)
    {
        $trip = Trip::findOrFail($id);
        $this->authorize('delete', $trip);
        $trip->delete();
        return response()->json(['message' => 'Trip deleted']);
    }

    // Mark trip as active (user is currently on this trip)
    public function activate($id)
    {
        $trip = Trip::findOrFail($id);
        $this->authorize('update', $trip);

        // Deactivate other trips
        Trip::where('user_id', $trip->user_id)->update(['is_active' => false]);
        
        // Activate this trip
        $trip->update(['is_active' => true]);

        return response()->json($trip);
    }

    // Get recommendations for auto-generated itinerary
    public function getRecommendations($id)
    {
        $trip = Trip::findOrFail($id);

        if ($trip->trip_type !== 'automatic') {
            return response()->json(['error' => 'Not an automatic trip'], 400);
        }

        $items = $this->recommendationEngine->generateAutoItinerary(
            $trip->user_id,
            $trip->destination,
            $trip->start_date->diffInDays($trip->end_date) + 1,
            $trip->center_lat,
            $trip->center_lng
        );

        return response()->json($items);
    }
}
