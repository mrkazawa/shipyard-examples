<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Uploads kept across deploys. Shipyard mounts the project's own disk at
 * storage/app, so every disk in config/filesystems.php that lives there
 * (`local`, `public`, and this example's `uploads`) is kept: Storage:: calls
 * need no change. Anything written elsewhere (resources/, public/) is gone
 * at the next deploy, when the app is rebuilt from git.
 */
class FileController extends Controller
{
    private const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB a file; the whole disk is 1 GiB

    private const NAME_LIMIT = 100;

    public function index(): View
    {
        $uploads = Storage::disk('uploads');
        $files = collect($uploads->files())
            ->map(fn (string $name) => ['name' => $name, 'size' => $uploads->size($name)]);

        return view('files', ['files' => $files, 'folder' => $uploads->path('')]);
    }

    public function store(Request $request): RedirectResponse
    {
        $upload = $request->file('file');
        abort_unless($upload?->isValid() ?? false, 400, 'Choose a file.');
        abort_if($upload->getSize() > self::MAX_UPLOAD_BYTES, 413, 'A file may be 10 MiB at most.');

        $name = $this->safeName($upload->getClientOriginalName());
        $upload->storeAs('', $name, 'uploads');
        Log::info("file {$name} saved");

        return redirect('/files', 303);
    }

    public function show(string $name): StreamedResponse
    {
        $uploads = Storage::disk('uploads');
        if ($name !== $this->safeName($name) || ! $uploads->exists($name)) {
            Log::warning("no file called {$name}");
            abort(404);
        }

        return $uploads->download($name);
    }

    /** The uploaded name, reduced to one that stays in the folder: no folders, no leading dot. */
    private function safeName(string $name): string
    {
        $cleaned = ltrim(preg_replace('/[^A-Za-z0-9._-]/', '_', basename($name)), '.');

        return substr($cleaned, 0, self::NAME_LIMIT) ?: 'upload';
    }
}
