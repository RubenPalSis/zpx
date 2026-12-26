// Aísla la interfaz de acceso, sin tocar la base de datos real ni enviar correos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

let server, browser, base;
const root = resolve(import.meta.dirname, '../..');
const types = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css' };
const stub = `window.supabase = { createClient: () => ({ auth: {
    getSession: async () => ({ data: { session: window.__session || null }, error: window.__sessionError || null }),
    signInWithPassword: async () => { if (window.__mode === 'throw') throw new TypeError('Failed to fetch');
        if (window.__mode === 'ok') { window.__session = { user: { id: 'mock-user', email: 'test@example.test' } }; return { error: null }; }
        return { error: { status: 503, message: 'unavailable' } }; },
    resetPasswordForEmail: async () => { throw new TypeError('Failed to fetch'); },
    onAuthStateChange: () => {},
}, from: (table) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'mock-user', partner: 'ruben', display_name: 'Prueba' }, error: null }) }), order: () => ({ range: async () => ({ data: [], error: null }) }) }) }) }) };`;

before(async () => {
    server = createServer(async (req, res) => {
        const path = new URL(req.url, 'http://localhost').pathname;
        if (path === '/admin/lib/supabase-2.117.3.js') { res.setHeader('content-type', 'application/javascript'); return res.end(stub); }
        const file = resolve(root, '.' + (path.endsWith('/') ? path + 'index.html' : path));
        if (!file.startsWith(root + sep)) { res.statusCode = 404; return res.end(); }
        try { const data = await readFile(file); res.setHeader('content-type', types[extname(file)] || 'application/octet-stream'); res.end(data); }
        catch { res.statusCode = 404; res.end(); }
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${server.address().port}/admin/`;
    browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM, args: ['--no-sandbox'] } : {});
});
after(async () => { await browser?.close(); if (server) { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); } });

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    test(`acceso recuperable tras caída de Auth (${viewport.width}px)`, async () => {
        const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
        try {
            await ctx.route('https://**/*', (route) => route.abort()); // nunca se conectan servicios externos
            const page = await ctx.newPage();
            const errors = [];
            page.on('pageerror', (err) => errors.push(err.message));
            await page.goto(base);
            await page.getByLabel('Correo electrónico').fill('test@example.test');
            await page.getByLabel('Contraseña').fill('contraseña-prueba');
            const enter = page.getByRole('button', { name: 'Entrar' });
            await enter.click();
            await page.getByRole('alert').getByText(/base de datos no está disponible/).waitFor();
            assert.equal(await enter.isEnabled(), true);
            assert.equal(await page.getByLabel('Correo electrónico').inputValue(), 'test@example.test');
            await page.evaluate(() => { window.__mode = 'throw'; });
            await enter.click();
            await page.getByRole('alert').getByText(/Supabase está pausado/).waitFor();
            assert.equal(await enter.isEnabled(), true);
            await page.getByRole('button', { name: '¿Has olvidado la contraseña?' }).click();
            await page.getByLabel('Correo electrónico').fill('test@example.test');
            const send = page.getByRole('button', { name: 'Enviar enlace' });
            await send.click();
            await page.getByRole('alert').getByText(/base de datos no está disponible/).waitFor();
            assert.equal(await send.isEnabled(), true);
            await page.getByRole('button', { name: 'Volver' }).click();
            await page.getByLabel('Correo electrónico').fill('test@example.test');
            await page.getByLabel('Contraseña').fill('contraseña-prueba');
            await page.evaluate(() => { window.__mode = 'ok'; });
            await enter.click();
            await page.getByRole('heading', { name: 'Cobros', exact: true }).waitFor();
            assert.deepEqual(errors, []);
        } finally { await ctx.close(); }
    });
}
