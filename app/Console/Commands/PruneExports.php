<?php

namespace App\Console\Commands;

use App\Models\Export;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Scheduled in routes/console.php, every day at 02:00 Jakarta time. A
 * command has the app's variables, database and files disk. Shipyard stops
 * one after 90 seconds (a scheduled task after 10 minutes): longer work
 * belongs in a queued job.
 */
class PruneExports extends Command
{
    private const KEEP_DAYS = 7;

    protected $signature = 'exports:prune';

    protected $description = 'Remove exports older than a week, and their files';

    public function handle(): int
    {
        $old = Export::where('created_at', '<', now()->subDays(self::KEEP_DAYS))->get();
        foreach ($old as $export) {
            if ($export->file !== null) {
                Storage::disk('uploads')->delete($export->file);
            }
            $export->delete();
        }
        $this->info(sprintf('prune: removed %d exports older than %d days', $old->count(), self::KEEP_DAYS));

        return self::SUCCESS;
    }
}
