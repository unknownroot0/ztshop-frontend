<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Shop state tables for the real data layer (Phase 4). These mirror the
 * demo client types (resources/js/lib/types.ts) so the storefront can
 * hydrate from and write through the API without shape changes:
 *
 *   purchase_limits  §25.1 global cart limits (singleton row)
 *   product_limits   §25.2 per-product quantity restrictions
 *   customer_limits  §25.3 per-customer overrides
 *   carts/cart_items server-side cart (cookie-token identity, user attachable)
 *   coupons          demo Coupon type
 *   banners          demo Banner type (image column holds data URLs too)
 *   reviews          demo Review type
 *   shipping_zones   demo ShipZone type
 *   settings         key/value store for the admin Settings screen
 *
 * Also alters products with the sale-discount and per-size stock overlays
 * the demo pricing engine needs (discountPct / sizeStock).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('group', 12)->default('retail')->after('role'); // §25.3: retail | wholesale | vip
        });

        Schema::table('products', function (Blueprint $table) {
            $table->unsignedTinyInteger('discount_pct')->default(0)->after('stock');
            $table->json('size_stock')->nullable()->after('discount_pct'); // { "XL": 12, ... }
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->text('notes')->nullable()->after('timeline');      // customer note
            $table->string('zone')->nullable()->after('notes');        // shipping zone name
            $table->string('invoice_no', 24)->nullable()->after('zone');
            $table->boolean('manual')->default(false)->after('invoice_no'); // created from admin console
        });

        Schema::create('purchase_limits', function (Blueprint $table) {
            $table->id();
            $table->boolean('enabled')->default(true);
            $table->string('applies_to', 10)->default('both'); // guests | customers | both
            $table->unsignedInteger('max_distinct_products')->nullable();
            $table->unsignedInteger('max_total_units')->nullable();
            $table->unsignedInteger('max_cart_value')->nullable();
            $table->unsignedInteger('min_cart_qty')->nullable()->default(1);
            $table->boolean('guest_checkout_enabled')->default(true);
            $table->unsignedInteger('guest_max_cart_value')->nullable();
            $table->json('group_limits')->nullable(); // { retail|wholesale|vip: {maxTotalUnits,maxCartValue} }
            $table->timestamps();
        });

        Schema::create('product_limits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('min')->default(1);
            $table->unsignedInteger('max_per_order')->nullable();
            $table->unsignedInteger('max_per_customer')->nullable();
            $table->boolean('allow_multiple')->default(true);
            $table->boolean('enabled')->default(false);
            $table->timestamps();
        });

        Schema::create('customer_limits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('enabled')->default(false);
            $table->unsignedInteger('max_total_units')->nullable();
            $table->unsignedInteger('max_cart_value')->nullable();
            $table->string('note')->nullable();
            $table->timestamps();
        });

        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->string('token', 40)->unique(); // guest identity cookie
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('size', 8)->nullable();
            $table->string('version', 12)->default('fan'); // fan | player
            $table->unsignedSmallInteger('qty')->default(1);
            $table->string('custom_name')->nullable();
            $table->string('custom_number', 4)->nullable();
            $table->timestamps();
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 24)->unique();
            $table->string('kind', 10); // percent | fixed | shipping
            $table->unsignedInteger('value')->default(0);
            $table->unsignedInteger('min_order')->default(0);
            $table->boolean('active')->default(true);
            $table->unsignedInteger('uses')->default(0);
            $table->timestamps();
        });

        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('slot', 16); // announcement | hero | promo
            $table->string('title');
            $table->string('subtitle')->nullable();
            $table->text('image')->nullable(); // URL or uploaded data URL
            $table->string('link')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedTinyInteger('rating')->default(5);
            $table->string('title')->nullable();
            $table->text('body')->nullable();
            $table->boolean('verified')->default(false);
            $table->timestamps();
        });

        Schema::create('shipping_zones', function (Blueprint $table) {
            $table->id();
            $table->string('zone');
            $table->string('areas');
            $table->unsignedInteger('fee')->default(0);
            $table->string('time', 32)->nullable();
            $table->string('courier')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 40)->unique();
            $table->json('value')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
        Schema::dropIfExists('shipping_zones');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('banners');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
        Schema::dropIfExists('customer_limits');
        Schema::dropIfExists('product_limits');
        Schema::dropIfExists('purchase_limits');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['group']);
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['notes', 'zone', 'invoice_no', 'manual']);
        });
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['discount_pct', 'size_stock']);
        });
    }
};
