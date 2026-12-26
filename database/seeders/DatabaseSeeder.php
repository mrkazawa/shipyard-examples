<?php

namespace Database\Seeders;

use App\Models\Note;
use Illuminate\Database\Seeder;

/** On Shipyard: Logs > Run a command, `php artisan db:seed --force`. */
class DatabaseSeeder extends Seeder
{
    private const SAMPLES = ['Deployed on Shipyard.', "Rows live in the project's database.", 'A redeploy keeps them.'];

    public function run(): void
    {
        foreach (self::SAMPLES as $body) {
            Note::create(['body' => $body]);
        }
        $this->command->info(sprintf('seed: added %d notes', count(self::SAMPLES)));
    }
}
