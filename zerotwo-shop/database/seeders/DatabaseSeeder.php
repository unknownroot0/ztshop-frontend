<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductLimit;
use App\Models\PurchaseLimit;
use App\Models\Review;
use App\Models\ShippingZone;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the demo store: the admin RBAC roster (random passwords — never
     * published; real access starts with the admin setup / invite flow), two
     * customers, the five storefront categories, the §25.2 demo products with
     * their limit rows, plus coupons, banners, shipping zones, reviews and
     * the §25.1 global limits — full parity with lib/data.ts seeds (Phase 4).
     */
    public function run(): void
    {
        // Admin roles (Phase 5 — passwords are random, not the old shared demo one).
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

        // Customers (random passwords as well — see UserFactory).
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

        // §25.2 demo products (slug = demo product id) so the server-side
        // limits and reviews attach to the exact products the plan references.
        $cat = ['club' => 'club', 'national' => 'national', 'cricket' => 'cricket', 'retro' => 'retro', 'accessories' => 'accessories'];
        $demoProducts = [
            ['slug' => 'barca-home-25', 'name' => 'FC Barcelona 25/26 Home Kit', 'team' => 'FC Barcelona', 'kind' => 'club', 'league' => 'La Liga', 'type' => 'Home Kit', 'kit' => ['primary' => '#004d98', 'secondary' => '#a50044', 'pattern' => 'stripes'], 'badge' => 'BESTSELLER', 'featured' => true, 'trending' => true, 'rating' => 4.9, 'reviews_count' => 412, 'stock' => 156, 'description' => 'Iconic blaugrana vertical stripes in official-style club cut.'],
            ['slug' => 'barca-away-25', 'name' => 'FC Barcelona 25/26 Away Kit', 'team' => 'FC Barcelona', 'kind' => 'club', 'league' => 'La Liga', 'type' => 'Away Kit', 'kit' => ['primary' => '#e8b93c', 'secondary' => '#101014', 'pattern' => 'gradient'], 'badge' => 'NEW', 'rating' => 4.7, 'stock' => 88, 'description' => 'Golden away strip with dark fade.'],
            ['slug' => 'rma-home-25', 'name' => 'Real Madrid 25/26 Home Kit', 'team' => 'Real Madrid', 'kind' => 'club', 'league' => 'La Liga', 'type' => 'Home Kit', 'kit' => ['primary' => '#f6f6f4', 'secondary' => '#1c2541', 'pattern' => 'plain', 'numberColor' => '#1c2541'], 'badge' => 'BESTSELLER', 'featured' => true, 'trending' => true, 'rating' => 4.9, 'reviews_count' => 395, 'stock' => 170, 'description' => 'Pure blanco home shirt with royal navy trim.'],
            ['slug' => 'mun-home-25', 'name' => 'Manchester United 25/26 Home Kit', 'team' => 'Manchester United', 'kind' => 'club', 'league' => 'Premier League', 'type' => 'Home Kit', 'kit' => ['primary' => '#da0a20', 'secondary' => '#101014', 'pattern' => 'plain'], 'badge' => 'HOT', 'featured' => true, 'trending' => true, 'rating' => 4.8, 'reviews_count' => 366, 'stock' => 148, 'description' => 'Legendary red shirt with black collar detail.'],
            ['slug' => 'arg-home-25', 'name' => 'Argentina 3-Star Home Kit', 'team' => 'Argentina', 'kind' => 'national', 'league' => 'CONMEBOL', 'type' => 'Home Kit', 'kit' => ['primary' => '#75aadb', 'secondary' => '#ffffff', 'pattern' => 'stripes', 'numberColor' => '#101014'], 'badge' => 'BESTSELLER', 'featured' => true, 'trending' => true, 'season' => '2025', 'rating' => 4.9, 'reviews_count' => 452, 'stock' => 198, 'description' => 'World-champion albiceleste sky blue and white stripes.'],
            ['slug' => 'bra-home-25', 'name' => 'Brazil 2025 Home Kit', 'team' => 'Brazil', 'kind' => 'national', 'league' => 'CONMEBOL', 'type' => 'Home Kit', 'kit' => ['primary' => '#ffdf1b', 'secondary' => '#009739', 'pattern' => 'plain', 'numberColor' => '#009739'], 'badge' => 'BESTSELLER', 'featured' => true, 'season' => '2025', 'rating' => 4.9, 'reviews_count' => 421, 'stock' => 187, 'description' => 'The canarinho yellow with green trim.'],
            ['slug' => 'ban-odi-25', 'name' => 'Bangladesh Cricket ODI Jersey 2025', 'team' => 'Bangladesh', 'kind' => 'cricket', 'league' => 'ICC', 'type' => 'ODI Kit', 'kit' => ['primary' => '#006a4e', 'secondary' => '#f42a41', 'pattern' => 'plain', 'numberColor' => '#ffffff'], 'badge' => 'BESTSELLER', 'featured' => true, 'trending' => true, 'season' => '2025', 'rating' => 4.9, 'reviews_count' => 476, 'stock' => 210, 'description' => 'The official-style Tigers ODI shirt in deep green with red flash stripes, breathable mesh back panel and embroidered BCB-inspired crest. Built for Mirpur heat and Chittagong humidity alike.'],
            ['slug' => 'retro-barca-92', 'name' => 'FC Barcelona Retro 1992 Home', 'team' => 'FC Barcelona', 'kind' => 'retro', 'league' => 'La Liga', 'type' => 'Retro Kit', 'kit' => ['primary' => '#004d98', 'secondary' => '#a50044', 'pattern' => 'stripes', 'numberColor' => '#f7d460'], 'badge' => 'LIMITED', 'season' => '1992', 'rating' => 4.8, 'stock' => 36, 'discount_pct' => 15, 'description' => 'Wembley 1992 — the shirt of the first European Cup. Wide collar, classic Meyba-era cut and blaugrana stripes in vintage tones. A collector piece.'],
            ['slug' => 'acc-ball-train', 'name' => 'ZT Training Football', 'team' => 'ZERO TWO', 'kind' => 'accessories', 'league' => 'Equipment', 'type' => 'Training Ball', 'kit' => ['primary' => '#f6f6f4', 'secondary' => '#101014', 'pattern' => 'plain'], 'rating' => 4.6, 'stock' => 132, 'base_price' => 990, 'is_jersey' => false, 'sizes' => ['OS'], 'description' => 'Machine-stitched training ball with high-air retention bladder. Built for club practice and street sessions. Size 5.'],
        ];

        foreach ($demoProducts as $dp) {
            $kind = $dp['kind'];
            unset($dp['kind']);
            Product::query()->create($dp + [
                'category_id' => Category::query()->where('kind', $cat[$kind])->value('id'),
                'sizes' => $dp['sizes'] ?? ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
                'is_jersey' => $dp['is_jersey'] ?? true,
                'base_price' => $dp['base_price'] ?? 1290,
            ]);
        }

        // Extra factory catalog so the API phase has depth to serve.
        Product::factory()->count(12)->create();

        // §25.1 global cart limits — SEED_LIMITS parity.
        PurchaseLimit::query()->create([
            'enabled' => true,
            'applies_to' => 'both',
            'max_distinct_products' => 10,
            'max_total_units' => 20,
            'max_cart_value' => null,
            'min_cart_qty' => 1,
            'guest_checkout_enabled' => true,
            'guest_max_cart_value' => 15000,
            'group_limits' => [
                'retail' => ['maxTotalUnits' => null, 'maxCartValue' => null],
                'wholesale' => ['maxTotalUnits' => 50, 'maxCartValue' => 200000],
                'vip' => ['maxTotalUnits' => 40, 'maxCartValue' => 150000],
            ],
        ]);

        // §25.2 per-product limits — the plan's example table.
        $limitsBySlug = [
            'barca-home-25' => ['min' => 1, 'max_per_order' => 5, 'max_per_customer' => null, 'allow_multiple' => true],
            'barca-away-25' => ['min' => 1, 'max_per_order' => 3, 'max_per_customer' => null, 'allow_multiple' => true],
            'retro-barca-92' => ['min' => 1, 'max_per_order' => 2, 'max_per_customer' => null, 'allow_multiple' => true],
            'acc-ball-train' => ['min' => 2, 'max_per_order' => 10, 'max_per_customer' => null, 'allow_multiple' => true],
        ];
        foreach ($limitsBySlug as $slug => $l) {
            $pid = Product::query()->where('slug', $slug)->value('id');
            if ($pid) {
                ProductLimit::query()->create($l + ['product_id' => $pid, 'enabled' => true]);
            }
        }

        // Coupons — SEED_COUPONS parity.
        foreach ([
            ['code' => 'ZT10', 'kind' => 'percent', 'value' => 10, 'min_order' => 1500, 'active' => true, 'uses' => 128],
            ['code' => 'WELCOME15', 'kind' => 'percent', 'value' => 15, 'min_order' => 2500, 'active' => true, 'uses' => 57],
            ['code' => 'FREESHIP', 'kind' => 'shipping', 'value' => 0, 'min_order' => 1000, 'active' => true, 'uses' => 214],
            ['code' => 'TIGERS200', 'kind' => 'fixed', 'value' => 200, 'min_order' => 2000, 'active' => true, 'uses' => 89],
            ['code' => 'RETRO25', 'kind' => 'percent', 'value' => 25, 'min_order' => 4000, 'active' => false, 'uses' => 12],
        ] as $c) {
            Coupon::query()->create($c);
        }

        // Shipping zones — SEED_SHIP_ZONES parity.
        foreach ([
            ['zone' => 'Inside Dhaka', 'areas' => 'All 49 thanas, Narayanganj, Gazipur, Savar', 'fee' => 80, 'time' => '1–2 days', 'courier' => 'Pathao / ZT Fleet', 'active' => true],
            ['zone' => 'Dhaka Division', 'areas' => 'Tangail, Munshiganj, Narsingdi, Manikganj', 'fee' => 110, 'time' => '2 days', 'courier' => 'Steadfast', 'active' => true],
            ['zone' => 'Chattogram Division', 'areas' => 'Ctg City, Cox’s Bazar, Cumilla, Noakhali', 'fee' => 130, 'time' => '2–3 days', 'courier' => 'Steadfast', 'active' => true],
            ['zone' => 'Khulna / Barishal', 'areas' => 'Khulna City, Jashore, Barishal, Patuakhali', 'fee' => 130, 'time' => '3 days', 'courier' => 'Steadfast', 'active' => true],
            ['zone' => 'Rajshahi / Rangpur', 'areas' => 'Rajshahi City, Bogura, Rangpur, Dinajpur', 'fee' => 130, 'time' => '3 days', 'courier' => 'Steadfast', 'active' => true],
            ['zone' => 'Sylhet Division', 'areas' => 'Sylhet City, Moulvibazar, Habiganj', 'fee' => 130, 'time' => '2–3 days', 'courier' => 'Steadfast', 'active' => true],
        ] as $z) {
            ShippingZone::query()->create($z);
        }

        // Banners — SEED_BANNERS parity.
        foreach ([
            ['slot' => 'announcement', 'title' => 'FREE CUSTOM NAME & NUMBER PRINTING ON ALL ORDERS OVER ৳2,500', 'active' => true],
            ['slot' => 'announcement', 'title' => 'NEW SEASON 25/26 CLUB KITS — IN STOCK NOW', 'active' => true],
            ['slot' => 'announcement', 'title' => 'CASH ON DELIVERY AVAILABLE NATIONWIDE', 'active' => true],
            ['slot' => 'hero', 'title' => 'WEAR THE GAME', 'subtitle' => 'Premium club, national and cricket jerseys — printed your way, delivered across Bangladesh.', 'active' => true],
            ['slot' => 'promo', 'title' => 'World Cup Cricket Collection', 'subtitle' => 'Tigers kit + every rival nation. Up to 15% off with code TIGERS200.', 'image' => '/img/cricket.jpg', 'link' => '/shop/cricket', 'active' => true],
        ] as $b) {
            Banner::query()->create($b);
        }

        // Reviews — SEED_REVIEWS parity (attached to the demo slugs).
        $reviews = [
            ['slug' => 'ban-odi-25', 'name' => 'Tanvir Ahmed', 'rating' => 5, 'title' => 'Best Tigers jersey in the market', 'body' => 'Fabric quality is genuinely premium. Green is deep and the red print is sharp. Got "RAKIB 07" printed and it looks exactly like broadcast shirts.', 'date' => '2025-11-02', 'verified' => true],
            ['slug' => 'ban-odi-25', 'name' => 'Nusrat Jahan', 'rating' => 5, 'title' => 'Perfect gift for my brother', 'body' => 'Ordered XL and the fit chart was accurate. Delivery to Chattogram took 2 days. The mesh panels really help in our weather.', 'date' => '2025-11-18', 'verified' => true],
            ['slug' => 'ban-odi-25', 'name' => 'Sakib Hasan', 'rating' => 4, 'title' => 'Very good, slightly loose', 'body' => 'Great quality for the price. I prefer a slimmer fit so would size down next time. Printing on back is excellent quality.', 'date' => '2025-12-01', 'verified' => true],
            ['slug' => 'arg-home-25', 'name' => 'Mehedi Hasan', 'rating' => 5, 'title' => ' Albiceleste perfection', 'body' => 'The stripes are properly aligned, collar feels premium. THREE STAR detail is embroidered, not printed. Worth every taka.', 'date' => '2025-10-26', 'verified' => true],
            ['slug' => 'arg-home-25', 'name' => 'Arif Islam', 'rating' => 5, 'title' => 'Looks like the real thing', 'body' => 'Wore it to a watch party and everyone asked where I got it. Customization with my name was done perfectly.', 'date' => '2025-11-09', 'verified' => true],
            ['slug' => 'barca-home-25', 'name' => 'Farhan Kabir', 'rating' => 5, 'title' => 'Blaugrana done right', 'body' => 'Stripes are wide and true to the 25/26 look. Fabric is thicker than expected — in a good way. ZERO TWO never disappoints.', 'date' => '2025-11-21', 'verified' => true],
            ['slug' => 'barca-home-25', 'name' => 'Zarin Tasnim', 'rating' => 4, 'title' => 'Great shirt, slow courier', 'body' => 'Product is 10/10 but the courier took 3 days. The jersey itself fits beautifully and the crest is heat-pressed cleanly.', 'date' => '2025-12-03', 'verified' => false],
            ['slug' => 'mun-home-25', 'name' => 'Rafi Chowdhury', 'rating' => 5, 'title' => 'Old Trafford quality', 'body' => 'The red is exactly the shade from TV. Packaging was premium — came in a branded poly with thank-you card.', 'date' => '2025-10-14', 'verified' => true],
            ['slug' => 'rma-home-25', 'name' => 'Imran Hossain', 'rating' => 5, 'title' => 'Clean blanco', 'body' => 'White fabric is thick and not see-through at all. Navy trim is elegant. Ordered player version and the fit is athletic.', 'date' => '2025-11-27', 'verified' => true],
            ['slug' => 'bra-home-25', 'name' => 'Tahmid Rahman', 'rating' => 5, 'title' => 'Canarinho yellow is vibrant', 'body' => 'Yellow pops beautifully. Green trim embroidery is neat. After 5 washes no colour fade. Recommended.', 'date' => '2025-11-11', 'verified' => true],
        ];
        foreach ($reviews as $r) {
            $pid = Product::query()->where('slug', $r['slug'])->value('id');
            if ($pid) {
                Review::query()->create([
                    'product_id' => $pid,
                    'name' => $r['name'],
                    'rating' => $r['rating'],
                    'title' => $r['title'],
                    'body' => $r['body'],
                    'verified' => $r['verified'],
                    'created_at' => $r['date'] . ' 12:00:00',
                ]);
            }
        }
    }
}
