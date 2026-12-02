'use strict';
// Usado somente pelo teste de integração. Não é carregado pelo aplicativo.
const { createHash, generateKeyPairSync, sign } = require('node:crypto');
const { privateKey, publicKey } = generateKeyPairSync('rsa', {modulusLength:2048});
const jwk = {...publicKey.export({format:'jwk'}),kid:'mock-key',alg:'RS256',use:'sig'};
const b64 = x => Buffer.from(JSON.stringify(x)).toString('base64url');
const realFetch = global.fetch;
const identities = {
    existing: { id:'google-existing', name:'Conta existente', email:'existing@example.invalid', verified:true },
    new: { id:'discord-new', name:'Conta nova', email:'new@example.invalid', verified:true },
    unverified: { id:'google-unverified', name:'Sem confirmação', email:'unsafe@example.invalid', verified:false },
    other: { id:'google-other', name:'Outra conta', email:'other@example.invalid', verified:true }
};
global.fetch = async (url, options = {}) => {
    const target = String(url);
    if (['https://oauth2.googleapis.com/token','https://discord.com/api/oauth2/token'].includes(target)) {
        const p = options.body;
        const [id, expected, nonce] = String(p.get('code')).split(':');
        if (!identities[id] || !p.get('client_secret') || p.get('grant_type') !== 'authorization_code' ||
            !p.get('redirect_uri') || !p.get('code_verifier') ||
            createHash('sha256').update(p.get('code_verifier')).digest('base64url') !== expected) {
            return Response.json({error:'invalid_grant'}, {status:400});
        }
        const result = {access_token:id,token_type:'Bearer'};
        if (target.includes('googleapis')) {
            const now = Math.floor(Date.now()/1000);
            const body = b64({alg:'RS256',kid:'mock-key'})+'.'+b64({iss:'https://accounts.google.com',aud:p.get('client_id'),iat:now,exp:now+60,sub:identities[id].id,nonce});
            result.id_token=body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url');
        }
        return Response.json(result);
    }
    if (target === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({keys:[jwk]});
    if (['https://openidconnect.googleapis.com/v1/userinfo','https://discord.com/api/v10/users/@me'].includes(target)) {
        const item = identities[String(options.headers.Authorization).replace('Bearer ','')];
        if (!item) return Response.json({}, {status:401});
        return Response.json({sub:item.id,id:item.id,name:item.name,username:item.name,email:item.email,email_verified:item.verified,verified:item.verified});
    }
    return realFetch(url, options);
};
