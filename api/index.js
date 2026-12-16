// BOT V55.3 - SAFE - BA ZAI KARYE BA KO SUPABASE YA BACE
const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN || 'MISSING_TOKEN');

// SUPABASE - LAZY - KADA YA KASHE BOT IDAN ENV YA BACE
let supa = null;
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    const { createClient } = require('@supabase/supabase-js');
    supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  } else {
    console.log('SUPABASE ENV MISSING - Bot will still reply');
  }
} catch(e) { console.log('Supabase init failed:', e.message); }

bot.start(async (ctx) => {
  const payload = ctx.startPayload || "";
  if(payload.startsWith('buy_')){
    const parts = payload.split('_');
    const points = parseInt(parts[1]);
    const stars = parseInt(parts[2]);
    await ctx.replyWithInvoice({
      title: `${points} Points - RealReferral PRO`,
      description: `Buy ${points} Points - Pay ${stars} Stars`,
      payload: `buy_${points}_${ctx.from.id}`,
      provider_token: "",
      currency: "XTR",
      prices: [{ label: `${points} Points`, amount: stars }],
    });
    return;
  }
  await ctx.reply('Welcome to RealReferral PRO! Tap Open App to start.', {
    reply_markup: { inline_keyboard: [[{ text: '📱 OPEN APP', web_app: { url: 'https://realreferral-bot.vercel.app' } }]] }
  });
});

bot.on('pre_checkout_query', (ctx) => ctx.answerPreCheckoutQuery(true));

bot.on('successful_payment', async (ctx) => {
  const pay = ctx.message.successful_payment;
  const payload = pay.invoice_payload;
  const parts = payload.split('_');
  const points = parseInt(parts[1]);
  const userId = parseInt(parts[2]);
  const starsPaid = pay.total_amount;
  let finalPoints = points;
  if(points >= 2500) finalPoints += 500;
  if(supa){
    try{
      const { data } = await supa.from('users').select('balance').eq('id', userId).single();
      const oldBal = data?.balance || 307;
      await supa.from('users').upsert({ id: userId, balance: oldBal + finalPoints, updated_at: new Date().toISOString() });
      await supa.from('payments').insert([{ user_id: userId, points: finalPoints, stars: starsPaid, payload: payload }]);
    }catch(e){ console.log(e); }
  }
  await ctx.reply(`✅ PAYMENT CONFIRMED!\n\n⭐ You paid: ${starsPaid} Stars\n💎 You got: ${finalPoints} Points\n\nTap Open App 👇`,
    { reply_markup: { inline_keyboard: [[{ text: '📱 OPEN APP - SEE MY POINTS', web_app: { url: 'https://realreferral-bot.vercel.app' } }]] } }
  );
});

module.exports = async (req, res) => {
  try {
    if(req.method === 'GET'){ res.status(200).send('Bot is running - Webhook OK'); return; }
    await bot.handleUpdate(req.body);
    res.status(200).send('OK');
  } catch(e){ console.log(e); res.status(200).send('OK'); }
};
