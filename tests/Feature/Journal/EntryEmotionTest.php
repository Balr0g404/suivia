<?php

use App\Enums\Emotion;
use App\Models\Food;
use App\Models\FoodEntry;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
    $this->food = Food::factory()->for($this->user)->create();
    $this->payload = ['date' => '2026-03-01', 'quantity_g' => 100, 'meal' => 'diner', 'food_id' => $this->food->id];
});

it('stores the emotion felt while eating', function () {
    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'stress'])->assertRedirect();

    expect(FoodEntry::query()->sole()->emotion)->toBe(Emotion::Stress);
});

it('keeps the emotion optional', function () {
    $this->post(route('entries.store'), $this->payload)->assertRedirect();

    expect(FoodEntry::query()->sole()->emotion)->toBeNull();
});

it('rejects an unknown emotion', function () {
    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'bof'])
        ->assertSessionHasErrors('emotion');
});

it('changes and clears the emotion on update', function () {
    $entry = FoodEntry::factory()->for($this->user)->create(['emotion' => Emotion::Joie]);

    $this->put(route('entries.update', $entry), [...$this->payload, 'emotion' => 'calme'])->assertRedirect();
    expect($entry->fresh()->emotion)->toBe(Emotion::Calme);

    $this->put(route('entries.update', $entry), [...$this->payload, 'emotion' => null])->assertRedirect();
    expect($entry->fresh()->emotion)->toBeNull();
});

it('ignores the emotion when the module is off', function () {
    $this->user->forceFill(['enabled_modules' => ['journal']])->save();

    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'stress'])->assertRedirect();

    expect(FoodEntry::query()->sole()->emotion)->toBeNull();
});

it('shows the emotion in the journal', function () {
    FoodEntry::factory()->for($this->user)->create(['date' => '2026-03-01', 'emotion' => Emotion::Ennui]);

    $this->get(route('journal.show', '2026-03-01'))
        ->assertInertia(fn ($page) => $page->where('groups.0.entries.0.emotion', 'ennui'));
});

it('accepts guilt and other as emotions', function () {
    foreach (['culpabilite' => Emotion::Culpabilite, 'autre' => Emotion::Autre] as $value => $case) {
        $this->post(route('entries.store'), [...$this->payload, 'emotion' => $value])->assertRedirect();
    }

    expect(FoodEntry::query()->orderBy('id')->pluck('emotion')->all())
        ->toBe([Emotion::Culpabilite, Emotion::Autre]);
});

it('stores a comment of up to 300 characters with the emotion', function () {
    $comment = str_repeat('é', 300);

    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'autre', 'emotion_comment' => $comment])->assertRedirect();

    expect(FoodEntry::query()->sole()->emotion_comment)->toBe($comment);
});

it('rejects a comment longer than 300 characters', function () {
    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'autre', 'emotion_comment' => str_repeat('a', 301)])
        ->assertSessionHasErrors('emotion_comment');
});

it('drops the comment when there is no emotion', function () {
    $this->post(route('entries.store'), [...$this->payload, 'emotion_comment' => 'orphelin'])->assertRedirect();

    expect(FoodEntry::query()->sole()->emotion_comment)->toBeNull();
});

it('rejects an emotion comment over 300 characters', function () {
    $this->post(route('entries.store'), [...$this->payload, 'emotion' => 'stress', 'emotion_comment' => str_repeat('a', 301)])
        ->assertSessionHasErrors('emotion_comment');
});

it('does not copy the emotion onto a duplicated entry', function () {
    $entry = FoodEntry::factory()->for($this->user)->for($this->food)->create([
        'date' => '2026-03-01', 'emotion' => Emotion::Stress, 'emotion_comment' => 'dispute',
    ]);

    $this->post(route('entries.duplicate', $entry), ['date' => '2026-03-02'])->assertRedirect();

    $copy = FoodEntry::query()->whereKeyNot($entry->id)->sole();

    expect($copy->emotion)->toBeNull()->and($copy->emotion_comment)->toBeNull();
});
