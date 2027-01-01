<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<\App\Models\Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $teams = [
            ['name' => 'Barcelona 25/26 Home', 'team' => 'FC Barcelona', 'league' => 'La Liga'],
            ['name' => 'Real Madrid 25/26 Home', 'team' => 'Real Madrid', 'league' => 'La Liga'],
            ['name' => 'Argentina 3-Star Home', 'team' => 'Argentina', 'league' => 'National'],
            ['name' => 'Brazil CBF Home', 'team' => 'Brazil', 'league' => 'National'],
            ['name' => 'Bangladesh Tigers ODI', 'team' => 'Bangladesh', 'league' => 'Cricket World Cup'],
        ];

        $team = fake()->randomElement($teams);

        return [
            'category_id' => Category::query()->inRandomOrder()->value('id'),
            'slug' => Str::slug($team['name'].'-'.fake()->unique()->numberBetween(1, 999)),
            'name' => $team['name'],
            'team' => $team['team'],
            'league' => $team['league'],
            'type' => fake()->randomElement(['home', 'away', 'third']),
            'base_price' => 1290,
            'is_jersey' => true,
            'badge' => fake()->randomElement([null, 'NEW', 'BESTSELLER', 'LIMITED', 'HOT']),
            'rating' => fake()->randomFloat(1, 4, 5),
            'reviews_count' => fake()->numberBetween(4, 320),
            'stock' => fake()->numberBetween(5, 140),
            'featured' => fake()->boolean(30),
            'trending' => fake()->boolean(30),
            'kit' => [
                'primary' => fake()->randomElement(['#a50044', '#004d98', '#0067b1', '#75295b', '#00285e']),
                'secondary' => fake()->randomElement(['#edbb00', '#ffed02', '#f5f5f5', '#ee1734']),
                'pattern' => fake()->randomElement(['plain', 'stripes', 'hoops', 'sash', 'half', 'center', 'gradient', 'shoulder']),
            ],
            'sizes' => ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
            'description' => fake()->sentence(12),
            'season' => '25/26',
        ];
    }
}
