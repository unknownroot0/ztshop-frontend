<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the demo store: the 7 admin RBAC accounts the console advertises
     * (see screens/admin/AdminLayout.tsx DEMO_ACCOUNTS), two customers, and
     * the five storefront categories.
     */
    public function run(): void
    {
        // Admin roles — the console's documented demo password is admin123.
        $admins = [
            'admin@zerotwoshop.com' => 'super_admin',
            'manager@zerotwoshop.com' => 'store_manager',
            'catalog@zerotwoshop.com' => 'product_manager',
            'orders@zerotwoshop.com' => 'order_manager',
            'content@zerotwoshop.com' => 'content_editor',
            'support@zerotwoshop.com' => 'support_agent',
            'viewer@zerotwoshop.com' => 'viewer',
        ];

        foreach ($admins as $email => $adminRole) {
            User::factory()->admin($adminRole)->create([
                'name' => ucfirst(str_replace('_', ' ', $adminRole)),
                'email' => $email,
            ]);
        }

        // Customers (factory password: "password").
        User::factory()->create([
            'name' => 'Rahim Uddin',
            'email' => 'customer@zerotwoshop.com',
        ]);
        User::factory()->create([
            'name' => 'Nusrat Jahan',
            'email' => 'nusrat@example.com',
        ]);

        // Storefront categories (mirrors CATEGORIES in lib/data.ts).
        $categories = [
            ['slug' => 'club', 'name' => 'Club Kits', 'kind' => 'club', 'sort' => 1],
            ['slug' => 'national', 'name' => 'National Teams', 'kind' => 'national', 'sort' => 2],
            ['slug' => 'cricket', 'name' => 'Cricket World Cup', 'kind' => 'cricket', 'sort' => 3],
            ['slug' => 'retro', 'name' => 'Retro Classics', 'kind' => 'retro', 'sort' => 4],
            ['slug' => 'accessories', 'name' => 'Accessories', 'kind' => 'accessories', 'sort' => 5],
        ];

        foreach ($categories as $category) {
            Category::query()->create($category);
        }

        // A starter catalog so the API phase has data to serve.
        Product::factory()->count(12)->create();
    }
}
