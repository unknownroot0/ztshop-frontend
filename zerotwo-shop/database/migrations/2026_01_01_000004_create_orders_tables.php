<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Orders schema mirroring the demo Order / OrderItem types. Pricing columns
 * hold BDT integers (the taka has no subunit in this store) and the timeline
 * is stored as JSON exactly like the demo client renders it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 16)->unique(); // demo ids: ZT-10432
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('email');
            $table->string('status', 20)->default('Pending'); // Pending | Confirmed | Printing | Shipped | Delivered | Cancelled
            $table->unsignedInteger('subtotal')->default(0);
            $table->unsignedInteger('discount')->default(0);
            $table->unsignedInteger('shipping')->default(0);
            $table->unsignedInteger('total')->default(0);
            $table->string('coupon', 24)->nullable();
            $table->json('address');
            $table->string('payment', 24);
            $table->json('timeline')->nullable();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('team')->nullable();
            $table->string('size', 8)->nullable();
            $table->string('version', 12)->default('fan'); // fan | player
            $table->unsignedInteger('qty')->default(1);
            $table->unsignedInteger('unit_price')->default(0);
            $table->string('custom_name')->nullable();
            $table->string('custom_number', 4)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
