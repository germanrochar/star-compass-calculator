import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compassPoint, horizontalCoordinates } from '../../resources/js/calculator.js';

const boulder = { latitudeDeg: 40.015, longitudeDeg: -105.2705 };
const fixtureTime = new Date('2026-07-15T04:00:00+00:00');

describe('horizontalCoordinates', () => {
    // Output of star-coordinates-calculator.py for option 3 (Vega); the README example differs in the eighth decimal.
    it('matches the sky-compass Vega calculation', () => {
        const { altitude, azimuth } = horizontalCoordinates({
            raDeg: 279.23473479,
            decDeg: 38.78368894,
            ...boulder,
            date: fixtureTime,
        });

        assert.ok(Math.abs(altitude - 65.7704037715104) < 1e-10, `altitude ${altitude}`);
        assert.ok(Math.abs(azimuth - 82.68200340472976) < 1e-10, `azimuth ${azimuth}`);
    });

    it('keeps Proxima Centauri below the horizon from Colorado all day', () => {
        for (let hour = 0; hour < 24; hour++) {
            const { altitude } = horizontalCoordinates({
                raDeg: 217.42894222,
                decDeg: -62.67949019,
                ...boulder,
                date: new Date(Date.UTC(2026, 6, 15, hour)),
            });

            assert.ok(altitude < 0, `hour ${hour}: altitude ${altitude}`);
        }
    });

    it('wraps azimuth into [0, 360) for Polaris near north', () => {
        for (let hour = 0; hour < 24; hour++) {
            const { altitude, azimuth } = horizontalCoordinates({
                raDeg: 37.95456067,
                decDeg: 89.26410897,
                ...boulder,
                date: new Date(Date.UTC(2026, 0, 1, hour)),
            });

            assert.ok(azimuth >= 0 && azimuth < 360, `azimuth ${azimuth}`);
            assert.ok(Math.min(azimuth, 360 - azimuth) < 1.5, `azimuth ${azimuth}`);
            assert.ok(Math.abs(altitude - boulder.latitudeDeg) < 1, `altitude ${altitude}`);
        }
    });
});

describe('compassPoint', () => {
    it('labels the sixteen compass points', () => {
        assert.equal(compassPoint(0), 'N');
        assert.equal(compassPoint(82.68), 'E');
        assert.equal(compassPoint(67.5), 'ENE');
        assert.equal(compassPoint(180), 'S');
        assert.equal(compassPoint(350), 'N');
        assert.equal(compassPoint(337.5), 'NNW');
    });
});
