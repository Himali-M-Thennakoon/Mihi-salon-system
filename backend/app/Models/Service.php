<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    protected $fillable = [
        'category',
        'name',
        'description',
        'price',
        'duration_minutes',
        'is_bridal',
        'is_active',
    ];

    protected $casts = [
        'is_bridal' => 'boolean',
        'is_active' => 'boolean',
        'price' => 'decimal:2',
    ];
}