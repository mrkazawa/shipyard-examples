<x-layout title="Exports">
    <p>The worker writes the notes to a CSV file. Without one, exports stay queued.</p>
    <form method="post" action="/exports">
        @csrf
        <button>Export the notes</button>
    </form>
    <table>
        <tr><th>#</th><th>Status</th><th>File</th></tr>
        @foreach ($exports as $export)
            <tr>
                <td>{{ $export->id }}</td>
                <td>{{ $export->status }}</td>
                <td>@if ($export->file)<a href="/files/{{ $export->file }}">{{ $export->file }}</a>@endif</td>
            </tr>
        @endforeach
    </table>
</x-layout>
