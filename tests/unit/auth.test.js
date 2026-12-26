import { test } from 'node:test';
import assert from 'node:assert/strict';

let sessionResult = { data: { session: null }, error: null };
let profileResult = { data: null, error: null };
const client = {
    auth: { getSession: async () => sessionResult },
    from: (table) => {
        assert.equal(table, 'profiles');
        return { select: () => ({ eq: () => ({ maybeSingle: async () => profileResult }) }) };
    },
};
globalThis.window = {
    ZW_CONFIG: { supabaseUrl: 'https://example.test', supabaseAnonKey: 'test-key' },
    supabase: { createClient: () => client },
};
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const { friendlyError, currentProfile } = await import('../../admin/js/api.js');

test('una caída de Supabase se distingue de una contraseña incorrecta', () => {
    for (const error of [new TypeError('Failed to fetch'), { name: 'AuthRetryableFetchError', status: 0 }, { status: 503, message: 'Service Unavailable' }]) {
        assert.match(friendlyError(error), /base de datos no está disponible/);
        assert.match(friendlyError(error), /proyecto de Supabase está pausado/);
    }
    assert.equal(friendlyError({ status: 400, message: 'Invalid login credentials' }), 'Correo o contraseña incorrectos.');
    assert.equal(friendlyError({ code: '42501' }), 'No tienes permiso para esta operación.');
});

test('no convierte un error recuperando sesión en un cierre de sesión', async () => {
    const error = { name: 'AuthRetryableFetchError', status: 503 };
    sessionResult = { data: null, error };
    await assert.rejects(currentProfile(), (e) => e === error);
    sessionResult = { data: { session: null }, error: null };
    assert.equal(await currentProfile(), null);
});

test('mantiene la verificación de perfil autorizado', async () => {
    const user = { id: 'test-user' };
    sessionResult = { data: { session: { user } }, error: null };
    profileResult = { data: null, error: null };
    assert.deepEqual(await currentProfile(), { user, profile: null });
    const profile = { id: user.id, partner: 'ruben' };
    profileResult = { data: profile, error: null };
    assert.deepEqual(await currentProfile(), { user, profile });
});
