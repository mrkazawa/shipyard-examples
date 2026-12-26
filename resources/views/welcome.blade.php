<x-layout title="Laravel on Shipyard">
    <p>{{ $greeting }}</p>
    <ul>
        <li>Database: <a href="/notes">{{ $notes }} notes</a> (<a href="/db">/db</a> checks it)</li>
        <li>Files kept across deploys: <a href="/files">{{ $files }} files</a></li>
        <li>Background worker: <a href="/exports">{{ $waiting }} exports waiting</a></li>
        @if ($visits === null)
            <li>Redis: not added (Settings &gt; Redis, then Redeploy)</li>
        @else
            <li>Redis: opened {{ $visits }} times</li>
        @endif
        <li>Health check: <a href="/up">/up</a></li>
    </ul>
</x-layout>
