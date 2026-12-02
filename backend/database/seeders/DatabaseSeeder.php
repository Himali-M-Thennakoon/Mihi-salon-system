<?php

namespace Database\Seeders;

use App\Models\Service;
use App\Models\User;
use App\Models\WorkingHour;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Admin Account
        User::create([
            'name' => 'Salon Admin',
            'email' => 'admin@glamaura.com',
            'phone' => '0771111111',
            'password' => Hash::make('Admin@123'),
            'role' => 'admin',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 2. Cashier Account
        User::create([
            'name' => 'Nimali Cashier',
            'email' => 'cashier@glamaura.com',
            'phone' => '0772222222',
            'password' => Hash::make('Cashier@123'),
            'role' => 'cashier',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 3. Staff Account (Bridal Artist)
        User::create([
            'name' => 'Kavindi Bridal Artist',
            'email' => 'staff@glamaura.com',
            'phone' => '0773333333',
            'password' => Hash::make('Staff@123'),
            'role' => 'staff',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 4. Salon Working Hours (0 = Sunday ... 6 = Saturday)
        $days = [
            ['day_of_week' => 0, 'open_time' => '09:00:00', 'close_time' => '17:00:00', 'is_closed' => false],
            ['day_of_week' => 1, 'open_time' => null,       'close_time' => null,       'is_closed' => true],
            ['day_of_week' => 2, 'open_time' => '09:00:00', 'close_time' => '18:00:00', 'is_closed' => false],
            ['day_of_week' => 3, 'open_time' => '09:00:00', 'close_time' => '18:00:00', 'is_closed' => false],
            ['day_of_week' => 4, 'open_time' => '09:00:00', 'close_time' => '18:00:00', 'is_closed' => false],
            ['day_of_week' => 5, 'open_time' => '09:00:00', 'close_time' => '19:00:00', 'is_closed' => false],
            ['day_of_week' => 6, 'open_time' => '08:30:00', 'close_time' => '19:00:00', 'is_closed' => false],
        ];
        foreach ($days as $day) {
            WorkingHour::create($day);
        }

        // 5. Sample Salon Services
        Service::create([
            'category' => 'Bridal Dressing',
            'name' => 'Kandyan Full Bridal Package',
            'description' => 'Complete Kandyan bridal dressing, hair, makeup, and saree draping.',
            'price' => 65000.00,
            'duration_minutes' => 180,
            'is_bridal' => true,
        ]);

        Service::create([
            'category' => 'Normal Dressing',
            'name' => 'Party Makeup & Hair Styling',
            'description' => 'Full evening glam makeup with hair curling or updo.',
            'price' => 7500.00,
            'duration_minutes' => 90,
            'is_bridal' => false,
        ]);

        Service::create([
            'category' => 'Facials',
            'name' => 'Gold Glow Cleanup & Facial',
            'description' => 'Deep cleansing, exfoliation, and hydrating gold mask.',
            'price' => 4500.00,
            'duration_minutes' => 60,
            'is_bridal' => false,
        ]);

        Service::create([
            'category' => 'Eyebrows & Threading',
            'name' => 'Full Face & Eyebrow Threading',
            'description' => 'Precision eyebrow shaping and upper lip threading.',
            'price' => 800.00,
            'duration_minutes' => 20,
            'is_bridal' => false,
        ]);
    }
}