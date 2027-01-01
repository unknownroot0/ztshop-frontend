<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Product photo gallery (Phase 4 — admin product CRUD over the API). The
 * admin editor uploads up to six photos as data URLs; without this column
 * they lived in localStorage only. Additive — the zero-touch bootstrap
 * applies it to existing installs without touching any data.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->json('images')->nullable()->after('size_stock'); // data URLs, first = cover
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['images']);
        });
    }
};
