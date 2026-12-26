<?php

namespace Tests\Feature;

use App\Models\Export;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('uploads');
    }

    public function test_the_home_page_counts_what_the_project_has(): void
    {
        $this->post('/notes', ['body' => 'A note'])->assertRedirect('/notes');

        $this->get('/')
            ->assertOk()
            ->assertSee('Laravel on Shipyard')
            ->assertSee('1 notes')
            ->assertSee('not added');
    }

    public function test_an_empty_note_is_refused(): void
    {
        $this->post('/notes', ['body' => ' '])->assertStatus(422);
    }

    public function test_an_export_writes_the_notes_to_a_csv_file(): void
    {
        $this->post('/notes', ['body' => 'A note']);

        // phpunit.xml sets QUEUE_CONNECTION=sync: the job runs at once.
        $this->post('/exports')->assertRedirect('/exports');

        $export = Export::sole();
        $this->assertSame(Export::DONE, $export->status);
        $this->assertStringContainsString('A note', Storage::disk('uploads')->get($export->file));
    }

    public function test_old_exports_are_pruned_with_their_files(): void
    {
        $this->post('/exports');
        $file = Export::sole()->file;
        $this->travel(8)->days();

        $this->artisan('exports:prune')->expectsOutputToContain('removed 1 exports')->assertSuccessful();

        $this->assertSame(0, Export::count());
        Storage::disk('uploads')->assertMissing($file);
    }
}
