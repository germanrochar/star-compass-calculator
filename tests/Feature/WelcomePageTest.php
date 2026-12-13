<?php

namespace Tests\Feature;

use Tests\TestCase;

class WelcomePageTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_it_shows_a_full_screen_sky_and_a_link_to_the_compass(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('images/welcome-sky.jpg', false)
            ->assertSee('Find a star')
            ->assertSee(route('compass'), false);
    }
}
