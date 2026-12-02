'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { isolated } = require('./helpers/mysql');

async function freePort() {
    const server = net.createServer();
    await new Promise((resolve,reject) => server.listen(0,'127.0.0.1',resolve).once('error',reject));
    const port = server.address().port;
    await new Promise(resolve => server.close(resolve));
    return port;
}

test('OAuth Google e Discord: estado, PKCE, sessão, cadastro e vínculo sem duplicar contas', async () => {
    const db = isolated();
    const port = await freePort();
    const base = 'http://127.0.0.1:' + port;
    const env = {...db.env, PORT:String(port), GOOGLE_CLIENT_ID:'fake-google', GOOGLE_CLIENT_SECRET:'fake-secret',
        DISCORD_CLIENT_ID:'fake-discord', DISCORD_CLIENT_SECRET:'fake-secret',
        GOOGLE_REDIRECT_URI:base+'/api/auth/google/callback', DISCORD_REDIRECT_URI:base+'/api/auth/discord/callback'};
    const child = spawn(process.execPath,['--require',path.resolve('tests/helpers/oauth-provider-mock.js'),'backend/server.js'],{env,stdio:['ignore','pipe','pipe']});
    let output = '';
    function request(route, method='GET', cookie='', data, origin) {
        return fetch(base+'/api/'+route,{method,redirect:'manual',headers:{'Content-Type':'application/json','X-Soberbrain-Request':'1',...(cookie?{Cookie:cookie}:{}),...(origin?{Origin:origin}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
    }
    const cookies = r => r.headers.getSetCookie().map(c => c.split(';')[0]);
    const session = r => cookies(r).find(c=>c.startsWith('sb=') && c.length>10);
    const begin = async (provider, linkedCookie) => {
        const r = linkedCookie
            ? await request('auth/'+provider+'/link','POST',linkedCookie,{},base)
            : await request('auth/'+provider);
        assert.equal(r.status, linkedCookie ? 200 : 303);
        const url = new URL(linkedCookie ? (await r.json()).url : r.headers.get('location'));
        const state = url.searchParams.get('state');
        const challenge = url.searchParams.get('code_challenge');
        assert.equal(url.searchParams.get('code_challenge_method'),'S256');
        assert.ok(state && challenge);
        assert.ok(r.headers.getSetCookie().some(c=>c.includes('HttpOnly') && c.includes('SameSite=Lax')));
        return {provider, state, challenge, nonce:url.searchParams.get('nonce') || '', cookie:cookies(r).find(c=>c.startsWith('sb_oauth='))};
    };
    const callback = (attempt, identity, cookie=attempt.cookie, provider=attempt.provider) =>
        request('auth/'+provider+'/callback?'+new URLSearchParams({state:attempt.state,code:identity+':'+attempt.challenge+':'+attempt.nonce}),'GET',cookie);
    try {
        await new Promise((resolve,reject) => {
            const timeout=setTimeout(()=>reject(new Error(output)),15000);
            child.stdout.on('data',d=>{output+=d;if(output.includes('Soberbrain: http://localhost:')){clearTimeout(timeout);resolve();}});
            child.stderr.on('data',d=>{output+=d;});
            child.once('exit',()=>{clearTimeout(timeout);reject(new Error(output));});
        });
        assert.deepEqual(await (await request('auth/providers')).json(),{google:true,discord:true});
        assert.equal((await request('auth/connections')).status,401);
        const local = await request('cadastro','POST','',{nome:'Usuário antigo',email:'existing@example.invalid',senha:'testesenha'});
        const lc=session(local);
        const old = await (await request('perfil','GET',lc)).json();
        // Coincidência de e-mail não dá acesso automático.
        const invalid=await begin('google');
        assert.match((await callback({...invalid,nonce:'wrong'},'other')).headers.get('location'),/oauth=provider/);
        const blocked=await callback(await begin('google'),'existing');
        assert.match(blocked.headers.get('location'),/oauth=existing/);
        assert.equal(session(blocked),undefined);
        // POST de outro site não inicia vínculo.
        assert.equal((await request('auth/google/link','POST',lc,{},'https://evil.example')).status,403);
        const linking=await begin('google',lc);
        const wrong=await callback(linking,'existing','sb_oauth='+'a'.repeat(64));
        assert.match(wrong.headers.get('location'),/oauth=state/);
        const linked=await callback(linking,'existing');
        assert.match(linked.headers.get('location'),/perfil.*oauth=linked/);
        const newSession=session(linked);
        assert.ok(newSession);
        assert.ok(linked.headers.getSetCookie().find(c=>c.startsWith('sb=')).includes('SameSite=Lax'));
        assert.deepEqual(await (await request('auth/connections','GET',newSession)).json(),{google:true,discord:false});
        assert.equal((await (await request('perfil','GET',newSession)).json()).id,old.id);
        assert.deepEqual((await (await request('exportar','GET',newSession)).json()).contas_conectadas,[{provedor:'google',provedor_id:'google-existing'}]);
        // Código/estado não pode ser reutilizado.
        assert.match((await callback(linking,'existing')).headers.get('location'),/oauth=state/);
        const login=await callback(await begin('google'),'existing');
        assert.equal(login.headers.get('location'),'/');
        assert.equal((await (await request('perfil','GET',session(login))).json()).id,old.id);
        // Discord cria usuário novo, e autentica a mesma identidade depois.
        const created=await callback(await begin('discord'),'new');
        assert.equal(created.headers.get('location'),'/pages/inicio.html');
        const dc=session(created);
        const other=await (await request('perfil','GET',dc)).json();
        assert.notEqual(other.id,old.id);
        const again=await callback(await begin('discord'),'new');
        assert.equal((await (await request('perfil','GET',session(again))).json()).id,other.id);
        assert.match((await callback(await begin('google',dc),'existing')).headers.get('location'),/oauth=collision/);
        // Não cria conta com e-mail não verificado.
        assert.match((await callback(await begin('google'),'unverified')).headers.get('location'),/oauth=email/);
        const crossProvider=await begin('google');
        assert.match((await callback(crossProvider,'other',crossProvider.cookie,'discord')).headers.get('location'),/oauth=state/);
        // Sessão encerrada durante autorização não pode vincular identidade.
        const loggedOut=await begin('google',dc);
        await request('sair','POST',dc,{});
        assert.match((await callback(loggedOut,'other')).headers.get('location'),/oauth=session/);
        assert.equal((await request('perfil','DELETE',session(again),{})).status,200);
        const after=await callback(await begin('discord'),'new');
        assert.equal(after.headers.get('location'),'/pages/inicio.html');
        assert.notEqual((await (await request('perfil','GET',session(after))).json()).id,other.id);
    } finally {
        if(child.exitCode===null && child.signalCode===null) {
            const done=new Promise(resolve=>child.once('exit',resolve)); child.kill(); await done;
        }
        await db.drop();
    }
});
