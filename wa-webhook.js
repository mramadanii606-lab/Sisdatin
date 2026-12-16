// wa-webhook.js - tempel ke repo Sisdatin, JANGAN ubah file lain
// Cara pakai ada di bawah file ini
const axios = require('axios');

module.exports = function(app){
  // Terima JSON dari Meta
  app.use('/webhook', require('express').json());

  // 1. Verifikasi webhook Meta
  app.get('/webhook', (req,res)=>{
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const VERIFY = process.env.WA_VERIFY_TOKEN || 'sisdatin123';
    if(mode==='subscribe' && token===VERIFY) return res.send(challenge);
    return res.sendStatus(403);
  });

  // 2. Terima pesan WA
  app.post('/webhook', async (req,res)=>{
    res.sendStatus(200); // balas Meta dulu, biar tidak timeout
    try{
      const msg = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      if(!msg || msg.type!=='text') return;
      const from = msg.from;
      const body = msg.text.body.trim();
      console.log('[WA] dari', from, ':', body);

      // Cek admin - pakai nama variabel yang sudah ada di Railway kamu
      const ADMINS = (process.env.WA_ADMIN_NUMBERS || process.env.ADMIN_NUMBERS || '').split(',').map(s=>s.trim()).filter(Boolean);
      if(ADMINS.length && !ADMINS.includes(from)){
        await kirim(from, 'Nomor ini bukan admin.');
        return;
      }

      const [cmd, ...rest] = body.split(' ');
      const c = cmd.toLowerCase();

      if(c==='/menu' || c==='menu' || c==='/start' || c==='halo' || c==='hai'){
        await kirim(from, 'SISDATIN WA AGENT\n\n/menu - menu ini\n/cek <nama> - cek perusahaan\n/list - 10 perusahaan terbaru\n/stat - statistik\n\nBalas dulu /menu kalau bot diam, berarti webhook sudah jalan.');
      }
      else if(c==='/cek'){
        await kirim(from, 'Cek: ' + rest.join(' ') + '\n\nFitur cek ke database menyusul. Webhook sudah jalan kalau pesan ini masuk.');
      }
      else if(c==='/list'){
        await kirim(from, 'Fitur /list menyusul. Webhook sudah jalan.');
      }
      else if(c==='/stat'){
        await kirim(from, 'Fitur /stat menyusul. Webhook sudah jalan.');
      }
      else{
        await kirim(from, 'Perintah tidak dikenal. Ketik /menu');
      }
    }catch(e){
      console.log('[WA ERROR]', e.response?.data || e.message);
    }
  });

  async function kirim(to, text){
    const TOKEN = process.env.WA_TOKEN;
    const PHONE_ID = process.env.WA_PHONE_ID;
    if(!TOKEN || !PHONE_ID){ console.log('[WA] TOKEN / PHONE_ID kosong'); return; }
    await axios.post(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      messaging_product:'whatsapp', to, type:'text', text:{body:text}
    }, { headers:{ Authorization:`Bearer ${TOKEN}`, 'Content-Type':'application/json' }});
    console.log('[WA] terkirim ke', to);
  }
};
// CARA PASANG (2 menit):
// 1. Upload file ini ke GitHub, sejajar server.js
// 2. Buka server.js, cari baris: const app = express();
//    Di bawahnya tambahkan 1 baris ini:
//    require('./wa-webhook')(app);
// 3. Push. Railway auto-deploy.
// 4. Tes di browser: https://datapenerapan-tatakelolakerja.up.railway.app/webhook?hub.mode=subscribe&hub.verify_token=ISI_TOKEN_KAMU&hub.challenge=12345
//    Harus muncul 12345. Kalau 404, server.js belum di-save / belum redeploy.
