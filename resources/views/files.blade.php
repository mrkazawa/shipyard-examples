<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Files on Shipyard</title>
    </head>
    <body>
        <h1>Files on Shipyard</h1>
        <p>Saved with <code>Storage::</code> in <code>{{ $folder }}</code>, on the project's own disk: kept across deploys.</p>
        <form method="post" action="/files" enctype="multipart/form-data">
            @csrf
            <input type="file" name="file" required> <button>Upload</button>
        </form>
        @error('file')<p>{{ $message }}</p>@enderror
        <ul>
            @forelse ($files as $file)
                <li><a href="/files/{{ $file['name'] }}">{{ $file['name'] }}</a> ({{ $file['size'] }} bytes)</li>
            @empty
                <li>No files yet.</li>
            @endforelse
        </ul>
    </body>
</html>
