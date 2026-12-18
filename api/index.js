const { Telegraf } = require('telegraf');
const bot = new Telegraf(process.env.BOT_TOKEN);

let supa = null;
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    const { createClient } = require('@supabase/supabase-js');
    supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  }
} catch(e) { console.log(e); }

bot.start(async (ctx) => {
  const payload = ctx.startPayload || "";

  if (payload.startsWith('buy_')) {
    const p = payload.split('_');
    const points = parseInt(p[1]);
    const stars = parseInt(p[2]);

    return ctx.replyWithInvoice({
      title: `${points} Points - RealReferral PRO`,
      description: `Buy ${points} Points for ${stars} Stars`,
      payload: `buy_${points}_${ctx.from.id}`,
      provider_token: "",
      currency: "XTR",
      prices: [{ label: `${points} Points`, amount: stars }]
    });
  }

  return ctx.reply('Welcome to RealReferral PRO! Tap Open App to start.', {
    reply_markup: { inline_keyboard: [[
      { text: '📱 OPEN APP', web_app: { url: 'https://realreferral-bot.vercel.app' } }
    ]]}
  });
});

bot.on('pre_checkout_query', (ctx) => ctx.answerPreCheckoutQuery(true));

bot.on('successful_payment', async (ctx) => {
  const pay = ctx.message.successful_payment;
  const p = pay.invoice_payload.split('_');
  const points = parseInt(p[1]);
  const userId = parseInt(p[2]);
  let finalPoints = points >= 2500 ? points + 500 : points;

  if (supa) {
    try {
      const { data } = await supa.from('users').select('balance').eq('id', userId).single();
      const oldBal = data?.balance || 0;
      await supa.from('users').upsert({ id: userId, balance: oldBal + finalPoints, updated_at: new Date().toISOString() });
      await supa.from('payments').insert([{ user_id: userId, points: finalPoints, stars: pay.total_amount, payload: pay.invoice_payload }]);
    } catch(e) { console.log(e); }
  }

  return ctx.reply(`✅ PAYMENT CONFIRMED!\n⭐ Paid: ${pay.total_amount} Stars\n💎 Got: ${finalPoints} Points`, {
    reply_markup: { inline_keyboard: [[
      { text: '📱 OPEN APP', web_app: { url: 'https://realreferral-bot.vercel.app' } }
    ]]}
  });
});

module.exports = async (req, res) => {
  if (req.method === 'GET') return res.status(200).send('Bot is running - Webhook OK');
  try { await bot.handleUpdate(req.body); } catch(e) { console.log(e); }
  return res.status(200).send('OK');
};
