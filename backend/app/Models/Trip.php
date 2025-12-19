<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Trip extends Model
{
    protected $fillable = [
        'user_id', 'title', 'destination', 'description', 'trip_type',
        'transit_type', 'start_date', 'end_date', 'center_lat', 'center_lng',
        'route_data', 'is_published', 'is_active'
    ];

    protected $casts = [
        'route_data' => 'json',
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function itineraries()
    {
        return $this->hasMany(Itinerary::class)->orderBy('day_number')->orderBy('order');
    }
}
