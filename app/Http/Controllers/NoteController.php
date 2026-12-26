<?php

namespace App\Http\Controllers;

use App\Models\Note;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\View\View;

class NoteController extends Controller
{
    private const SHOWN = 50; // notes the page lists, newest first

    public function index(): View
    {
        return view('notes', ['notes' => Note::latest('id')->limit(self::SHOWN)->get()]);
    }

    public function store(Request $request): RedirectResponse
    {
        // $request->validate() would send the browser back to the form; this
        // answers 422 instead, as every Shipyard example does for an empty note.
        $validator = Validator::make($request->all(), ['body' => ['required', 'string', 'max:'.Note::BODY_LIMIT]]);
        abort_if($validator->fails(), 422, $validator->errors()->first());

        $note = Note::create($validator->validated());
        Log::info("note {$note->id} added");

        return redirect('/notes', 303);
    }
}
