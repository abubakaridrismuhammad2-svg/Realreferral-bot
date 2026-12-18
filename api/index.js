const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN || 'MISSING');

let supa = null;
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    const { createClient } = require('@supabase/supabase-js');
    supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  }
} catch (e) {
  console.log('SUPABASE ERROR:', e.message);
}

bot.start(async (ctx) => {
  console.log('START ISO:', ctx.from.id, 'payload:', ctx.startPayload || 'babu');

  const payload = ctx.startPayload || '';

  if (payload.startsWith('buy_')) {
    const p = payload.split('_');
    const points = parseInt(p[1]);
    const stars = parseInt(p[2]);

    return ctx.replyWithInvoice({
      title: `${points} Points - RealReferral PRO`,
      description: `Buy ${points} Points for ${stars} Stars`,
      payload: `buy_${points}_${ctx.from.id}`,
      provider_token: '',
      currency: 'XTR',
      prices: [{ label: `${points} Points`, amount: stars }]
    });
  }

  return ctx.reply('Welcome to RealReferral PRO! Tap Open App to start.', {
    reply_markup: {
      inline_keyboard: [[
        { text: '📱 OPEN APP', web_app: { url: 'https://realreferral-bot.vercel.app' } }
      ]]
    }
  });
});

bot.on('pre_checkout_query', (ctx) => ctx.answerPreCheckoutQuery(true));

bot.on('successful_payment', async (ctx) => {
  const pay = ctx.message.successful_payment;
  const p = pay.invoice_payload.split('_');
  const points = parseInt(p[1]);
  const userId = parseInt(p[2]);
  const finalPoints = points >= 2500 ? points + 500 : points;

  console.log('PAYMENT ISO:', userId, finalPoints, pay.total_amount);

  if (supa) {
    try {
      const { data } = await supa.from('users').select('balance').eq('id', userId).single();
      const oldBal = data?.balance || 0;
      await supa.from('users').upsert({
        id: userId,
        balance: oldBal + finalPoints,
        updated_at: new Date().toISOString()
      });
      await supa.from('payments').insert([{
        user_id: userId,
        points: finalPoints,
        stars: pay.total_amount,
        payload: pay.invoice_payload
      }]);
    } catch (e) {
      console.log('PAYMENT DB ERROR:', e.message);
    }
  }

  return ctx.reply(
    `✅ PAYMENT CONFIRMED!\n⭐ Paid: ${pay.total_amount} Stars\n💎 Got: ${finalPoints} Points`,
    {
      reply_markup: {
        inline_keyboard: [[
          { text: '📱 OPEN APP', web_app: { url: 'https://realreferral-bot.vercel.app' } }
        ]]
      }
    }
  );
});

module.exports = async (req, res) => {
  console.log('REQUEST ISO:', req.method, JSON.stringify(req.body || {}));

  if (req.method === 'GET') {
    return res.status(200).send(
      'Bot running | BOT_TOKEN: ' + (process.env.BOT_TOKEN ? 'YES len=' + process.env.BOT_TOKEN.length : 'MISSING') +
      ' | SUPABASE_URL: ' + (process.env.SUPABASE_URL ? 'YES' : 'MISSING') +
      ' | SUPABASE_KEY: ' + (process.env.SUPABASE_KEY ? 'YES' : 'MISSING')
    );
  }

  try {
    await bot.handleUpdate(req.body);
    console.log('HANDLEUPDATE YA GAMA LAFIYA');
  } catch (e) {
    console.log('ERROR:', e.message);
  }

  return res.status(200).send('OK');
};
