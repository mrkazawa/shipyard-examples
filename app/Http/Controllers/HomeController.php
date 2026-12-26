<?php

namespace App\Http\Controllers;

use App\Models\Export;
use App\Models\Note;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use RedisException;

/** The home page: what the project has, each line a live answer from it. */
class HomeController extends Controller
{
    public function __invoke(): View
    {
        return view('welcome', [
            // Your own variable: set GREETING in the Variables tab, then Redeploy (config/app.php).
            'greeting' => config('app.greeting'),
            'notes' => Note::count(),
            'files' => count(Storage::disk('uploads')->files()),
            'waiting' => Export::where('status', Export::QUEUED)->count(),
            'visits' => $this->countVisit(),
        ]);
    }

    /**
     * Adds one to the visit counter in Redis; null when there is no Redis to
     * ask. Shipyard sets REDIS_URL once the project has one (Settings > Redis).
     * It holds 96 MB: use it for caches, sessions and queues, not for records.
     */
    private function countVisit(): ?int
    {
        if (config('database.redis.default.url') === null) {
            return null;
        }

        try {
            return Redis::incr('visits');
        } catch (RedisException $exception) {
            Log::warning("Redis did not answer: {$exception->getMessage()}");

            return null;
        }
    }
}
