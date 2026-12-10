<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use RuntimeException;

#[Signature('catalog:build
    {--bsc= : Bright Star Catalogue (VizieR V/50) TSV export}
    {--names= : IAU Catalog of Star Names text file}
    {--output= : Directory that receives the catalog JSON and manifest}')]
#[Description('Build the hashed star catalog JSON that the browser searches and calculates from')]
class BuildStarCatalog extends Command
{
    private const GREEK = [
        'Alp' => 'α', 'Bet' => 'β', 'Gam' => 'γ', 'Del' => 'δ', 'Eps' => 'ε', 'Zet' => 'ζ',
        'Eta' => 'η', 'The' => 'θ', 'Iot' => 'ι', 'Kap' => 'κ', 'Lam' => 'λ', 'Mu' => 'μ',
        'Nu' => 'ν', 'Xi' => 'ξ', 'Omi' => 'ο', 'Pi' => 'π', 'Rho' => 'ρ', 'Sig' => 'σ',
        'Tau' => 'τ', 'Ups' => 'υ', 'Phi' => 'φ', 'Chi' => 'χ', 'Psi' => 'ψ', 'Ome' => 'ω',
    ];

    private const SUPERSCRIPTS = ['1' => '¹', '2' => '²', '3' => '³', '4' => '⁴', '5' => '⁵', '6' => '⁶', '7' => '⁷', '8' => '⁸', '9' => '⁹'];

    public const CONSTELLATIONS = [
        'And' => 'Andromeda', 'Ant' => 'Antlia', 'Aps' => 'Apus', 'Aqr' => 'Aquarius', 'Aql' => 'Aquila',
        'Ara' => 'Ara', 'Ari' => 'Aries', 'Aur' => 'Auriga', 'Boo' => 'Boötes', 'Cae' => 'Caelum',
        'Cam' => 'Camelopardalis', 'Cnc' => 'Cancer', 'CVn' => 'Canes Venatici', 'CMa' => 'Canis Major',
        'CMi' => 'Canis Minor', 'Cap' => 'Capricornus', 'Car' => 'Carina', 'Cas' => 'Cassiopeia',
        'Cen' => 'Centaurus', 'Cep' => 'Cepheus', 'Cet' => 'Cetus', 'Cha' => 'Chamaeleon', 'Cir' => 'Circinus',
        'Col' => 'Columba', 'Com' => 'Coma Berenices', 'CrA' => 'Corona Australis', 'CrB' => 'Corona Borealis',
        'Crv' => 'Corvus', 'Crt' => 'Crater', 'Cru' => 'Crux', 'Cyg' => 'Cygnus', 'Del' => 'Delphinus',
        'Dor' => 'Dorado', 'Dra' => 'Draco', 'Equ' => 'Equuleus', 'Eri' => 'Eridanus', 'For' => 'Fornax',
        'Gem' => 'Gemini', 'Gru' => 'Grus', 'Her' => 'Hercules', 'Hor' => 'Horologium', 'Hya' => 'Hydra',
        'Hyi' => 'Hydrus', 'Ind' => 'Indus', 'Lac' => 'Lacerta', 'Leo' => 'Leo', 'LMi' => 'Leo Minor',
        'Lep' => 'Lepus', 'Lib' => 'Libra', 'Lup' => 'Lupus', 'Lyn' => 'Lynx', 'Lyr' => 'Lyra',
        'Men' => 'Mensa', 'Mic' => 'Microscopium', 'Mon' => 'Monoceros', 'Mus' => 'Musca', 'Nor' => 'Norma',
        'Oct' => 'Octans', 'Oph' => 'Ophiuchus', 'Ori' => 'Orion', 'Pav' => 'Pavo', 'Peg' => 'Pegasus',
        'Per' => 'Perseus', 'Phe' => 'Phoenix', 'Pic' => 'Pictor', 'Psc' => 'Pisces', 'PsA' => 'Piscis Austrinus',
        'Pup' => 'Puppis', 'Pyx' => 'Pyxis', 'Ret' => 'Reticulum', 'Sge' => 'Sagitta', 'Sgr' => 'Sagittarius',
        'Sco' => 'Scorpius', 'Scl' => 'Sculptor', 'Sct' => 'Scutum', 'Ser' => 'Serpens', 'Sex' => 'Sextans',
        'Tau' => 'Taurus', 'Tel' => 'Telescopium', 'Tri' => 'Triangulum', 'TrA' => 'Triangulum Australe',
        'Tuc' => 'Tucana', 'UMa' => 'Ursa Major', 'UMi' => 'Ursa Minor', 'Vel' => 'Vela', 'Vir' => 'Virgo',
        'Vol' => 'Volans', 'Vul' => 'Vulpecula',
    ];

    public function handle(): int
    {
        $bscPath = $this->option('bsc') ?: database_path('data/bsc5.tsv');
        $namesPath = $this->option('names') ?: database_path('data/iau-csn.txt');
        $outputDir = $this->option('output') ?: public_path('catalog');

        $stars = $this->readBrightStars($bscPath);
        $named = 0;
        $added = 0;

        foreach ($this->readIauNames($namesPath) as $entry) {
            if ($entry['hr'] !== null && isset($stars[$entry['hr']])) {
                $stars[$entry['hr']]['name'] = $entry['name'];
                $stars[$entry['hr']]['con'] ??= $entry['con'];
                $named++;

                continue;
            }

            $stars['iau:'.$entry['name']] = [
                'id' => $entry['designation'],
                'name' => $entry['name'],
                'bayer' => null,
                'flamsteed' => null,
                'con' => $entry['con'],
                'ra' => $entry['ra'],
                'dec' => $entry['dec'],
                'mag' => $entry['mag'],
            ];
            $added++;
        }

        $rows = array_values($stars);
        usort($rows, fn (array $a, array $b) => $a['mag'] <=> $b['mag']);

        $json = json_encode([
            'fields' => ['id', 'name', 'bayer', 'flamsteed', 'con', 'ra', 'dec', 'mag'],
            'constellations' => self::CONSTELLATIONS,
            'stars' => array_map(fn (array $star) => [
                $star['id'],
                $star['name'],
                $star['bayer'],
                $star['flamsteed'],
                $star['con'],
                round($star['ra'], 5),
                round($star['dec'], 5),
                $star['mag'],
            ], $rows),
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

        $fileName = 'stars.'.substr(hash('sha256', $json), 0, 12).'.json';

        File::ensureDirectoryExists($outputDir);

        foreach (File::glob($outputDir.'/stars.*.json') as $stale) {
            if (basename($stale) !== $fileName) {
                File::delete($stale);
            }
        }

        File::put($outputDir.'/'.$fileName, $json);
        File::put($outputDir.'/manifest.json', json_encode([
            'stars' => $fileName,
            'count' => count($rows),
        ], JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)."\n");

        $this->components->info(sprintf(
            'Wrote %s: %d stars, %d with IAU names, %d named stars added from outside the Bright Star Catalogue.',
            $fileName, count($rows), $named + $added, $added,
        ));

        return self::SUCCESS;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function readBrightStars(string $path): array
    {
        $stars = [];

        foreach ($this->lines($path) as $line) {
            $columns = explode("\t", $line);

            if (count($columns) < 6 || ! ctype_digit(trim($columns[0]))) {
                continue;
            }

            [$hr, $designation, , $ra, $dec, $mag] = $columns;

            if (trim($ra) === '' || trim($dec) === '' || trim($mag) === '') {
                continue;
            }

            $designation = str_pad($designation, 10);
            $con = trim(substr($designation, 7, 3));
            $con = array_key_exists($con, self::CONSTELLATIONS) ? $con : null;
            $letter = self::GREEK[trim(substr($designation, 3, 3))] ?? null;
            $flamsteed = trim(substr($designation, 0, 3));

            $stars[(int) $hr] = [
                'id' => 'HR '.(int) $hr,
                'name' => null,
                'bayer' => $letter && $con ? $letter.(self::SUPERSCRIPTS[$designation[6]] ?? '') : null,
                'flamsteed' => ctype_digit($flamsteed) && $con ? (int) $flamsteed : null,
                'con' => $con,
                'ra' => $this->sexagesimal($ra) * 15,
                'dec' => $this->sexagesimal($dec),
                'mag' => (float) $mag,
            ];
        }

        if ($stars === []) {
            throw new RuntimeException("No stars found in {$path}.");
        }

        return $stars;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function readIauNames(string $path): array
    {
        $entries = [];

        foreach ($this->lines($path) as $line) {
            if ($line === '' || str_starts_with($line, '#') || str_starts_with($line, '$')) {
                continue;
            }

            $tokens = preg_split('/\s+/', trim($line));

            if (end($tokens) === '*') {
                array_pop($tokens);
            }

            if (count($tokens) < 12) {
                continue;
            }

            [$con, , , $mag, , , , $ra, $dec] = array_slice($tokens, -10, 9);
            $designation = trim(mb_substr($line, 36, 13));

            $entries[] = [
                'name' => trim(mb_substr($line, 18, 18)),
                'designation' => $designation,
                'hr' => preg_match('/^HR (\d+)$/', $designation, $match) ? (int) $match[1] : null,
                'con' => array_key_exists($con, self::CONSTELLATIONS) ? $con : null,
                'ra' => (float) $ra,
                'dec' => (float) $dec,
                'mag' => (float) $mag,
            ];
        }

        return $entries;
    }

    private function sexagesimal(string $value): float
    {
        $value = trim($value);
        $sign = str_starts_with($value, '-') ? -1 : 1;
        [$whole, $minutes, $seconds] = array_map('floatval', preg_split('/\s+/', ltrim($value, '+-')));

        return $sign * ($whole + $minutes / 60 + $seconds / 3600);
    }

    /**
     * @return list<string>
     */
    private function lines(string $path): array
    {
        if (! File::exists($path)) {
            throw new RuntimeException("Catalog source not found: {$path}");
        }

        return preg_split('/\r?\n/', File::get($path));
    }
}
