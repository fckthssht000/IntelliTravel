<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PlaceController;
use App\Http\Controllers\InteractionController;
use App\Http\Controllers\TripController;
use App\Http\Controllers\ItineraryController;
use App\Http\Controllers\UserPreferenceController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/auth/google', [AuthController::class, 'googleRedirect']);
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/interactions', [InteractionController::class, 'store']);
    Route::resource('trips', TripController::class);
    Route::post('trips/{id}/activate', [TripController::class, 'activate']);
    Route::get('trips/{id}/recommendations', [TripController::class, 'getRecommendations']);
    
    // Itineraries
    Route::resource('itineraries', ItineraryController::class);
    Route::get('trips/{tripId}/itineraries', [ItineraryController::class, 'byTrip']);
    Route::post('trips/{tripId}/calculate-route', [ItineraryController::class, 'calculateRoute']);
    Route::get('trips/{tripId}/route-details', [ItineraryController::class, 'routeDetails']);
    Route::get('itineraries/search-places', [ItineraryController::class, 'searchPlaces']);
    Route::get('itineraries/suggest-places', [ItineraryController::class, 'suggestPlaces']);
    
    // User Preferences
    Route::get('preferences', [UserPreferenceController::class, 'show']);
    Route::put('preferences', [UserPreferenceController::class, 'update']);
    Route::post('preferences/analyze', [UserPreferenceController::class, 'analyzeHistory']);
    
    // Existing routes (keep these)
    Route::get('/places/recommended', [PlaceController::class, 'recommended']);
    Route::get('/places/popular', [PlaceController::class, 'popular']);
    Route::get('/places/high-rated', [PlaceController::class, 'highRated']);
    Route::get('/places/reverse', [PlaceController::class, 'reverseGeocode']);
    Route::get('/places/autocomplete', [PlaceController::class, 'autocomplete']);
    Route::get('/places/search', [PlaceController::class, 'search']);
    Route::get('/places/photo', [PlaceController::class, 'photo']);
    Route::post('/interactions', [InteractionController::class, 'store']);
});
