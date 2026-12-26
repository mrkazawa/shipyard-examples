<?php

namespace App\Http\Controllers;

use App\Jobs\ExportNotes;
use App\Models\Export;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\View\View;

class ExportController extends Controller
{
    private const SHOWN = 50; // exports the page lists, newest first

    public function index(): View
    {
        return view('exports', ['exports' => Export::latest('id')->limit(self::SHOWN)->get()]);
    }

    /** Only queues the work: the worker does it, so this page answers at once. */
    public function store(): RedirectResponse
    {
        $export = Export::create();
        ExportNotes::dispatch($export);
        Log::info("export {$export->id} queued");

        return redirect('/exports', 303);
    }
}
