import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';

import { normalize, prepareCatalog, searchStars } from '../../resources/js/catalog.js';

const catalogDir = new URL('../../public/catalog/', import.meta.url);
const { stars: fileName } = JSON.parse(readFileSync(new URL('manifest.json', catalogDir)));
const stars = prepareCatalog(JSON.parse(readFileSync(new URL(fileName, catalogDir))));

const labels = (query) => searchStars(stars, query).map((star) => star.label);

describe('searchStars', () => {
    it('finds stars by proper name, brightest first', () => {
        assert.equal(labels('vega')[0], 'Vega');
        assert.equal(labels('si')[0], 'Sirius');
        assert.equal(labels('Proxima')[0], 'Proxima Centauri');
    });

    it('finds stars by Bayer, Flamsteed, and HR designations', () => {
        assert.equal(labels('alpha lyr')[0], 'Vega');
        assert.equal(labels('α Ori')[0], 'Betelgeuse');
        assert.equal(labels('alpha ursa minor')[0], 'Polaris');
        assert.equal(labels('58 ori')[0], 'Betelgeuse');
        assert.equal(labels('HR 7001')[0], 'Vega');
        assert.equal(labels('alpha1 cen')[0], 'Rigil Kentaurus');
    });

    it('ignores accents and returns nothing for blank input', () => {
        assert.equal(labels('citala')[0], 'Citalá');
        assert.deepEqual(labels('   '), []);
    });

    it('lists the brightest stars of a constellation', () => {
        assert.deepEqual(labels('orion').slice(0, 2), ['Rigel', 'Betelgeuse']);
    });
});

describe('normalize', () => {
    it('folds superscripts, accents, and punctuation', () => {
        assert.equal(normalize('  α¹ Cen '), 'α1 cen');
        assert.equal(normalize('Boötes'), 'bootes');
        assert.equal(normalize('HR-7001'), 'hr 7001');
    });
});

describe('catalog file', () => {
    it('is the only hashed catalog in public/catalog', () => {
        const files = readdirSync(catalogDir).filter((name) => name.startsWith('stars.'));

        assert.deepEqual(files, [fileName]);
    });
});
