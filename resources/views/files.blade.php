<x-layout title="Files">
    <p>Saved with <code>Storage::</code> in <code>{{ $folder }}</code>, on the project's own disk.</p>
    <form method="post" action="/files" enctype="multipart/form-data">
        @csrf
        <input type="file" name="file" required> <button>Upload</button>
    </form>
    <ul>
        @forelse ($files as $file)
            <li><a href="/files/{{ $file['name'] }}">{{ $file['name'] }}</a> ({{ $file['size'] }} bytes)</li>
        @empty
            <li>No files yet.</li>
        @endforelse
    </ul>
</x-layout>
