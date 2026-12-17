// src/tests/utils/format.utils.spec.ts

import { formatContext } from '../../app/utils/format.utils';

describe('formatContext', () => {
    it('muestra potencias de 2 como números redondos', () => {
        expect(formatContext(1_048_576)).toBe('1M');
        expect(formatContext(1_048_575)).toBe('1M');
        expect(formatContext(262_144)).toBe('256k');
        expect(formatContext(131_072)).toBe('128k');
        expect(formatContext(524_288)).toBe('512k');
    });

    it('muestra valores decimales con hasta dos decimales', () => {
        expect(formatContext(1_050_000)).toBe('1.05M');
        expect(formatContext(1_000_000)).toBe('1M');
        expect(formatContext(500_000)).toBe('500k');
        expect(formatContext(128_000)).toBe('128k');
    });

    it('devuelve null sin valor', () => {
        expect(formatContext(undefined)).toBeNull();
        expect(formatContext(0)).toBeNull();
    });
});
