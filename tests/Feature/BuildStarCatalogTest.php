<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class BuildStarCatalogTest extends TestCase
{
    private string $outputDir;

    protected function setUp(): void
    {
        parent::setUp();

        $this->outputDir = sys_get_temp_dir().'/star-catalog-'.uniqid();
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->outputDir);

        parent::tearDown();
    }

    public function test_it_writes_a_hashed_catalog_with_well_known_stars(): void
    {
        $this->artisan('catalog:build', ['--output' => $this->outputDir])->assertSuccessful();

        $manifest = File::json($this->outputDir.'/manifest.json');
        $this->assertMatchesRegularExpression('/^stars\.[0-9a-f]{12}\.json$/', $manifest['stars']);

        $catalog = File::json($this->outputDir.'/'.$manifest['stars']);
        $this->assertSame(['id', 'name', 'bayer', 'flamsteed', 'con', 'ra', 'dec', 'mag'], $catalog['fields']);
        $this->assertSame($manifest['count'], count($catalog['stars']));
        $this->assertGreaterThan(9000, $manifest['count']);
        $this->assertSame('Lyra', $catalog['constellations']['Lyr']);

        $byName = collect($catalog['stars'])->keyBy(1);

        $expected = [
            'Sirius' => ['HR 2491', 101.28715533, -16.71611586],
            'Betelgeuse' => ['HR 2061', 88.79293900, 7.40706400],
            'Vega' => ['HR 7001', 279.23473479, 38.78368894],
            'Polaris' => ['HR 424', 37.95456067, 89.26410897],
            'Proxima Centauri' => ['GJ 551', 217.42894222, -62.67949019],
        ];

        foreach ($expected as $name => [$id, $ra, $dec]) {
            $star = $byName->get($name);

            $this->assertNotNull($star, "{$name} is missing");
            $this->assertSame($id, $star[0]);
            $this->assertEqualsWithDelta($ra, $star[5], 0.01, "{$name} right ascension");
            $this->assertEqualsWithDelta($dec, $star[6], 0.01, "{$name} declination");
        }

        $this->assertSame(['α', 3, 'Lyr'], array_slice($byName->get('Vega'), 2, 3));
        $this->assertSame('υ', $byName->get('Lesath')[2]);

        $magnitudes = array_column($catalog['stars'], 7);
        $sorted = $magnitudes;
        sort($sorted);
        $this->assertSame($sorted, $magnitudes);
    }

    public function test_rebuilding_keeps_the_same_name_and_removes_stale_catalogs(): void
    {
        File::ensureDirectoryExists($this->outputDir);
        File::put($this->outputDir.'/stars.000000000000.json', '{}');

        $this->artisan('catalog:build', ['--output' => $this->outputDir])->assertSuccessful();
        $first = File::json($this->outputDir.'/manifest.json')['stars'];

        $this->artisan('catalog:build', ['--output' => $this->outputDir])->assertSuccessful();

        $this->assertSame($first, File::json($this->outputDir.'/manifest.json')['stars']);
        $this->assertSame(
            [$first],
            array_map('basename', File::glob($this->outputDir.'/stars.*.json')),
        );
    }
}
