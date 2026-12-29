const { createClient } = require('@supabase/supabase-js');

const supa = createClient(
  process.env.SUPABASE_URL || 'https://hgdxkzzgzmiropkrdfhm.supabase.co',
  process.env.SUPABASE_KEY
);

module.exports = async (req, res) => {
  try {
    const { data: ads, error } = await supa
      .from('ads')
      .select('*')
      .lte('remaining', 0)
      .eq('notified', false);

    if (error) return res.status(500).json({ error: error.message });
    if (!ads || ads.length === 0) return res.status(200).json({ sent: 0 });

    let sent = 0;
    for (const ad of ads) {
      const text =
        '✅ An gama kallon ad dinka!\n\n' +
        '📌 Ad: ' + ad.title + '\n' +
        '👀 Views: ' + ad.total_views + '/' + ad.total_views + '\n' +
        '🔗 ' + ad.link + '\n\n' +
        'Ka bude app din idan kana son dora wani ad din.';

      const r = await fetch(
        'https://api.telegram.org/bot' + process.env.BOT_TOKEN + '/sendMessage',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: ad.owner, text })
        }
      );
      const j = await r.json();
      if (j.ok) sent++;

      await supa.from('ads').update({ notified: true }).eq('id', ad.id);
    }

    return res.status(200).json({ sent });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
