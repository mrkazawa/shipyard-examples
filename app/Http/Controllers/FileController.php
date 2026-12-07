<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Uploads kept across deploys. Shipyard mounts the project's own disk at
 * storage/app, so Laravel's `local` disk (storage/app/private) and `public`
 * disk (storage/app/public) both live on it: Storage:: calls need no
 * change. Anything written elsewhere (resources/, public/) is gone at the
 * next deploy, when the app is rebuilt from git.
 */
class FileController extends Controller
{
    private const FOLDER = 'uploads';

    private const MAX_UPLOAD_KIB = 10240; // 10 MiB a file; the whole disk is 1 GiB

    private const NAME_LIMIT = 100;

    public function index(): View
    {
        $files = collect(Storage::files(self::FOLDER))
            ->map(fn (string $path) => ['name' => basename($path), 'size' => Storage::size($path)])
            ->sortBy('name');

        return view('files', ['files' => $files, 'folder' => Storage::path(self::FOLDER)]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate(['file' => ['required', 'file', 'max:'.self::MAX_UPLOAD_KIB]]);
        $upload = $request->file('file');
        $upload->storeAs(self::FOLDER, $this->safeName($upload->getClientOriginalName()));

        return redirect('/files', 303);
    }

    public function show(string $name): StreamedResponse
    {
        $path = self::FOLDER.'/'.$name;
        abort_unless($name === $this->safeName($name) && Storage::exists($path), 404);

        return Storage::download($path);
    }

    /** The uploaded name, reduced to one that stays in the folder: no folders, no leading dot. */
    private function safeName(string $name): string
    {
        $cleaned = ltrim(preg_replace('/[^A-Za-z0-9._-]/', '_', basename($name)), '.');

        return substr($cleaned, 0, self::NAME_LIMIT) ?: 'upload';
    }
}
