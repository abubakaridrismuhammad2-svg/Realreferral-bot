const { Telegraf } = require('telegraf');
const bot = new Telegraf(process.env.BOT_TOKEN || 'MISSING');

bot.start(async (ctx) => {
  const payload = ctx.startPayload || "";
  if (payload.startsWith('buy_')) {
    const p = payload.split('_');
    return ctx.replyWithInvoice({
      title: `${p[1]} Points - RealReferral PRO`,
      description: `Buy ${p[1]} Points for ${p[2]} Stars`,
      payload: `buy_${p[1]}_${ctx.from.id}`,
      provider_token: "",
      currency: "XTR",
      prices: [{ label: `${p[1]} Points`, amount: parseInt(p[2]) }]
    });
  }
  return ctx.reply('Welcome to RealReferral PRO! Bot yana aiki ✅');
});

bot.on('pre_checkout_query', (ctx) => ctx.answerPreCheckoutQuery(true));

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    return res.status(200).send(
      'Bot running | BOT_TOKEN: ' + (process.env.BOT_TOKEN ? 'YES len=' + process.env.BOT_TOKEN.length : 'MISSING') +
      ' | SUPABASE_URL: ' + (process.env.SUPABASE_URL ? 'YES' : 'MISSING') +
      ' | SUPABASE_KEY: ' + (process.env.SUPABASE_KEY ? 'YES' : 'MISSING')
    );
  }
  try { await bot.handleUpdate(req.body); } catch(e) { console.log('ERROR:', e.message); }
  return res.status(200).send('OK');
};
