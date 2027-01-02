import { parseOnOff } from '../../utils/menu.js';
import { chatCard } from '../../utils/chatDesign.js';

/** Saklar global fitur bot untuk seluruh grup; pengaturan dilakukan dari chat pribadi admin. */
export default {
  name: 'fiturbot',
  aliases: ['botfitur', 'fitur bot'],
  category: 'ADMIN',
  description: 'Aktifkan atau matikan seluruh fitur bot di semua grup dari chat pribadi admin',
  usage: '.fiturbot on|off|status (chat pribadi admin)',
  access: 'admin',
  cooldown: 2,
  feature: 'botfeatures',
  async run(ctx) {
    const p = ctx.env.COMMAND_PREFIX;
    if (ctx.msg.isGroup) {
      ctx.reply(chatCard('Gunakan Chat Pribadi', `Pengaturan fitur bot untuk semua grup hanya bisa dilakukan lewat chat pribadi bot.\n\nKirim *${p}fiturbot on*, *${p}fiturbot off*, atau *${p}fiturbot status* ke bot.`, { icon: '⚠️' }));
      return;
    }

    const settings = ctx.app.repos.settings;
    const current = settings.getBool('bot_features_groups', true);
    const arg = (ctx.args[0] || 'status').toLowerCase();
    if (arg === 'status') {
      ctx.reply(chatCard('Status Fitur Bot Semua Grup', `Fitur bot di semua grup: *${current ? '🟢 AKTIF' : '🔴 MATI'}*\n\nAktifkan semua: *${p}fiturbot on*\nMatikan semua: *${p}fiturbot off*\n\n_Pengaturan ini hanya memengaruhi grup. Chat pribadi bot tetap aktif._`, { icon: '🌐' }));
      return;
    }

    const value = parseOnOff(arg);
    if (value === null) {
      ctx.reply(chatCard('Format Perintah', `• *${p}fiturbot on*\n• *${p}fiturbot off*\n• *${p}fiturbot status*`, { icon: '💡' }));
      return;
    }

    settings.setBool('bot_features_groups', value);
    ctx.reply(chatCard(value ? 'Fitur Bot Semua Grup Aktif' : 'Fitur Bot Semua Grup Dimatikan', value
      ? '🟢 Semua fitur bot kembali aktif di seluruh grup.'
      : '🔴 Semua fitur bot dimatikan di seluruh grup. Fitur non-AI seperti command umum dan game dimatikan di grup. Perintah AI serta auto-reply AI tetap mengikuti pengaturan AI masing-masing. Chat pribadi bot tetap aktif dan pengaturan ini bisa diubah lagi dari chat pribadi admin.', { icon: '🌐' }));
  },
};