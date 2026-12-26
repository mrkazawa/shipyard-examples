<x-layout title="Notes">
    <form method="post" action="/notes">
        @csrf
        <input name="body" maxlength="{{ App\Models\Note::BODY_LIMIT }}" required placeholder="A note"> <button>Add</button>
    </form>
    <ul>
        @forelse ($notes as $note)
            <li>{{ $note->body }} <small>{{ $note->created_at->format('Y-m-d H:i') }}</small></li>
        @empty
            <li>No notes yet.</li>
        @endforelse
    </ul>
</x-layout>
