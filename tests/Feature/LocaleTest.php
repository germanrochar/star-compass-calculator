<?php

namespace Tests\Feature;

use Tests\TestCase;

class LocaleTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_a_spanish_browser_sees_spanish_and_a_note_that_star_names_are_in_english(): void
    {
        $this->withHeader('Accept-Language', 'es-MX,es;q=0.9')
            ->get('/')
            ->assertOk()
            ->assertSee('lang="es"', false)
            ->assertSee('Buscar una estrella')
            ->assertDontSee('Find a star');

        $this->withHeader('Accept-Language', 'es-MX,es;q=0.9')
            ->get('/compass')
            ->assertOk()
            ->assertSee('Los nombres de las estrellas están en inglés.')
            ->assertSee('Usar mi ubicación')
            ->assertSee('Busca una estrella, p. ej. Vega', false)
            ->assertDontSee('Use my location');
    }

    public function test_choosing_english_overrides_a_spanish_browser(): void
    {
        $this->from('/compass')
            ->withHeader('Accept-Language', 'es')
            ->get('/locale/en')
            ->assertRedirect('/compass')
            ->assertCookie('locale', 'en');

        $this->withHeader('Accept-Language', 'es')
            ->withCookie('locale', 'en')
            ->get('/compass')
            ->assertOk()
            ->assertSee('Use my location')
            ->assertDontSee('Los nombres de las estrellas están en inglés.');
    }

    public function test_an_unknown_locale_is_not_found(): void
    {
        $this->get('/locale/fr')->assertNotFound();
    }
}
