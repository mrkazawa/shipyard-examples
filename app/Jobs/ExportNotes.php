<?php

namespace App\Jobs;

use App\Models\Export;
use App\Models\Note;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Slow work, done outside the web requests: writes every note to a CSV file
 * on the files disk.
 *
 * On Shipyard: Tasks > Background worker, command
 * `php artisan queue:work --tries=3`. It runs beside the web server, in the
 * same container, with the same variables, database and files disk; what it
 * logs shows in the Logs tab. Shipyard starts it again within a minute of a
 * deploy, a restart or a crash.
 */
class ExportNotes implements ShouldQueue
{
    use Queueable;

    /** An export pruned before a worker ever ran has nothing left to do. */
    public bool $deleteWhenMissingModels = true;

    public function __construct(public Export $export) {}

    public function handle(): void
    {
        $file = "notes-{$this->export->id}.csv";
        $csv = fopen('php://temp', 'w+');
        fputcsv($csv, ['id', 'note', 'written at'], escape: '');
        // lazy: a thousand rows at a time in memory, however many notes there are.
        foreach (Note::lazyByIdDesc() as $note) {
            fputcsv($csv, [$note->id, $note->body, $note->created_at], escape: '');
        }
        rewind($csv);
        Storage::disk('uploads')->put($file, $csv);
        fclose($csv);

        $this->export->update(['status' => Export::DONE, 'file' => $file]);
        Log::info("export {$this->export->id} done: {$file}");
    }

    /** Called once every try has failed; Laravel has already logged the error. */
    public function failed(?Throwable $exception): void
    {
        $this->export->update(['status' => Export::FAILED]);
    }
}
