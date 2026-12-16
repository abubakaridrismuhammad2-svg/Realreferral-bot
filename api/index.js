const { Telegraf } = require('telegraf');
const bot = new Telegraf(process.env.BOT_TOKEN);

bot.start((ctx) => ctx.reply('Welcome! Bot yana aiki yanzu ✅'));

module.exports = async (req, res) => {
  if(req.method === 'GET'){ res.status(200).send('Bot is running'); return; }
  try{ await bot.handleUpdate(req.body); }catch(e){ console.log(e); }
  res.status(200).send('OK');
};
