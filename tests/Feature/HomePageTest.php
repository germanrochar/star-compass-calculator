<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class HomePageTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    public function test_it_points_the_page_at_the_current_catalog(): void
    {
        $manifest = File::json(public_path('catalog/manifest.json'));

        $this->get('/compass')
            ->assertOk()
            ->assertSee('data-catalog-url="'.asset('catalog/'.$manifest['stars']).'"', false)
            ->assertSee('Use my location');
    }

    public function test_it_still_renders_when_the_catalog_has_not_been_built(): void
    {
        $this->app->usePublicPath(sys_get_temp_dir().'/missing-public-'.uniqid());

        $this->get('/compass')
            ->assertOk()
            ->assertSee('data-catalog-url=""', false);
    }
}
