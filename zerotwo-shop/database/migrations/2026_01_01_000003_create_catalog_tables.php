<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Catalog schema mirroring the demo data model (resources/js/lib/types.ts →
 * Category / Product). The storefront still serves its catalog from the
 * client-side demo dataset; these tables are the landing zone for the
 * API-driven phase.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('kind', 20); // club | national | cricket | retro | accessories
            $table->string('tagline')->nullable();
            $table->unsignedInteger('sort')->default(0);
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('team');
            $table->string('league')->nullable();
            $table->string('type')->nullable(); // home | away | third | training | item
            $table->unsignedInteger('base_price');
            $table->boolean('is_jersey')->default(true);
            $table->string('badge', 12)->nullable(); // NEW | BESTSELLER | LIMITED | HOT
            $table->decimal('rating', 3, 1)->default(0);
            $table->unsignedInteger('reviews_count')->default(0);
            $table->unsignedInteger('stock')->default(0);
            $table->boolean('featured')->default(false);
            $table->boolean('trending')->default(false);
            $table->json('kit')->nullable();   // primary/secondary/pattern kit colors
            $table->json('sizes')->nullable(); // available sizes
            $table->text('description')->nullable();
            $table->string('season', 16)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
    }
};
