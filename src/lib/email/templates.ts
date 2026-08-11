import type { Locale } from '../../types';

/**
 * Branded, localized transactional email templates.
 *
 * Table-based layout with fully inline CSS on purpose: Gmail strips <style>
 * blocks, Outlook ignores flexbox/grid, and several clients drop background
 * images. Everything below degrades to readable text if the styling is
 * stripped entirely, and every template ships a plain-text alternative
 * (a missing text/plain part is itself a spam-score penalty).
 */

interface Copy {
  subject: string;
  preheader: string;
  heading: string;
  body: string;
  cta: string;
  /** Shown under the button for clients that mangle links. */
  fallback: string;
  expiry: string;
  ignore: string;
  footerTag: string;
}

const CONFIRM: Record<Locale, Copy> = {
  en: {
    subject: 'Confirm your GTAViceNews account',
    preheader: 'One click and your account is live.',
    heading: 'Welcome to Vice City',
    body: 'You\'re one step away. Confirm your email address to activate your account, post in the forum, publish theories and start earning XP.',
    cta: 'Confirm my account',
    fallback: 'Button not working? Paste this link into your browser:',
    expiry: 'This link expires in 24 hours.',
    ignore: 'If you didn\'t create this account, you can safely ignore this email.',
    footerTag: 'GTA VI news, theories and community',
  },
  tr: {
    subject: 'GTAViceNews hesabını doğrula',
    preheader: 'Tek tıkla hesabın aktif olsun.',
    heading: 'Vice City\'e Hoş Geldin',
    body: 'Sadece bir adım kaldı. Hesabını aktifleştirmek, foruma yazmak, teori paylaşmak ve XP kazanmaya başlamak için e-posta adresini doğrula.',
    cta: 'Hesabımı doğrula',
    fallback: 'Buton çalışmıyor mu? Bu bağlantıyı tarayıcına yapıştır:',
    expiry: 'Bu bağlantı 24 saat içinde geçerliliğini yitirir.',
    ignore: 'Bu hesabı sen oluşturmadıysan bu e-postayı yok sayabilirsin.',
    footerTag: 'GTA VI haberleri, teorileri ve topluluğu',
  },
  es: {
    subject: 'Confirma tu cuenta de GTAViceNews',
    preheader: 'Un clic y tu cuenta estará activa.',
    heading: 'Bienvenido a Vice City',
    body: 'Estás a un paso. Confirma tu dirección de correo para activar tu cuenta, publicar en el foro, compartir teorías y empezar a ganar XP.',
    cta: 'Confirmar mi cuenta',
    fallback: '¿El botón no funciona? Pega este enlace en tu navegador:',
    expiry: 'Este enlace caduca en 24 horas.',
    ignore: 'Si no creaste esta cuenta, puedes ignorar este correo.',
    footerTag: 'Noticias, teorías y comunidad de GTA VI',
  },
  de: {
    subject: 'Bestätige dein GTAViceNews-Konto',
    preheader: 'Ein Klick und dein Konto ist aktiv.',
    heading: 'Willkommen in Vice City',
    body: 'Nur noch ein Schritt. Bestätige deine E-Mail-Adresse, um dein Konto zu aktivieren, im Forum zu posten, Theorien zu veröffentlichen und XP zu sammeln.',
    cta: 'Konto bestätigen',
    fallback: 'Button funktioniert nicht? Füge diesen Link in deinen Browser ein:',
    expiry: 'Dieser Link läuft in 24 Stunden ab.',
    ignore: 'Falls du dieses Konto nicht erstellt hast, kannst du diese E-Mail ignorieren.',
    footerTag: 'GTA VI News, Theorien und Community',
  },
};

const RECOVERY: Record<Locale, Copy> = {
  en: {
    subject: 'Reset your GTAViceNews password',
    preheader: 'Set a new password in one click.',
    heading: 'Password reset',
    body: 'We received a request to reset the password for your account. Click below to choose a new one.',
    cta: 'Set a new password',
    fallback: 'Button not working? Paste this link into your browser:',
    expiry: 'This link expires in 1 hour and can only be used once.',
    ignore: 'If you didn\'t request this, ignore this email — your password stays unchanged.',
    footerTag: 'GTA VI news, theories and community',
  },
  tr: {
    subject: 'GTAViceNews şifreni sıfırla',
    preheader: 'Tek tıkla yeni şifreni belirle.',
    heading: 'Şifre sıfırlama',
    body: 'Hesabının şifresini sıfırlama talebi aldık. Yeni bir şifre belirlemek için aşağıya tıkla.',
    cta: 'Yeni şifre belirle',
    fallback: 'Buton çalışmıyor mu? Bu bağlantıyı tarayıcına yapıştır:',
    expiry: 'Bu bağlantı 1 saat geçerlidir ve yalnızca bir kez kullanılabilir.',
    ignore: 'Bu talebi sen yapmadıysan bu e-postayı yok say — şifren değişmeden kalır.',
    footerTag: 'GTA VI haberleri, teorileri ve topluluğu',
  },
  es: {
    subject: 'Restablece tu contraseña de GTAViceNews',
    preheader: 'Elige una nueva contraseña en un clic.',
    heading: 'Restablecer contraseña',
    body: 'Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic abajo para elegir una nueva.',
    cta: 'Elegir nueva contraseña',
    fallback: '¿El botón no funciona? Pega este enlace en tu navegador:',
    expiry: 'Este enlace caduca en 1 hora y solo puede usarse una vez.',
    ignore: 'Si no lo solicitaste, ignora este correo: tu contraseña no cambiará.',
    footerTag: 'Noticias, teorías y comunidad de GTA VI',
  },
  de: {
    subject: 'Setze dein GTAViceNews-Passwort zurück',
    preheader: 'Neues Passwort mit einem Klick.',
    heading: 'Passwort zurücksetzen',
    body: 'Wir haben eine Anfrage erhalten, das Passwort deines Kontos zurückzusetzen. Klicke unten, um ein neues zu wählen.',
    cta: 'Neues Passwort wählen',
    fallback: 'Button funktioniert nicht? Füge diesen Link in deinen Browser ein:',
    expiry: 'Dieser Link läuft in 1 Stunde ab und ist nur einmal gültig.',
    ignore: 'Falls du das nicht angefordert hast, ignoriere diese E-Mail — dein Passwort bleibt unverändert.',
    footerTag: 'GTA VI News, Theorien und Community',
  },
};

/** Escapes text destined for an HTML attribute or text node. */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render(copy: Copy, actionUrl: string, siteUrl: string): { html: string; text: string } {
  const url = esc(actionUrl);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${esc(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0b0714;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(copy.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0b0714;padding:32px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#140d24;border:1px solid rgba(255,255,255,0.10);border-radius:16px;overflow:hidden;">

    <tr><td style="padding:28px 32px 8px 32px;" align="center">
      <a href="${esc(siteUrl)}" style="text-decoration:none;font-family:'Trebuchet MS',Helvetica,Arial,sans-serif;font-size:20px;font-weight:bold;letter-spacing:1px;color:#ff2e88;">GTA<span style="color:#22d3ee;">VICE</span><span style="color:#fde047;">NEWS</span></a>
    </td></tr>

    <tr><td style="padding:16px 32px 0 32px;">
      <h1 style="margin:0 0 14px 0;font-family:'Trebuchet MS',Helvetica,Arial,sans-serif;font-size:24px;line-height:1.25;color:#fde047;font-weight:bold;">${esc(copy.heading)}</h1>
      <p style="margin:0 0 24px 0;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#c9c4d6;">${esc(copy.body)}</p>
    </td></tr>

    <tr><td align="center" style="padding:0 32px 24px 32px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td align="center" style="border-radius:999px;background-color:#ff2e88;">
          <a href="${url}" style="display:inline-block;padding:14px 34px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(copy.cta)}</a>
        </td>
      </tr></table>
    </td></tr>

    <tr><td style="padding:0 32px 8px 32px;">
      <p style="margin:0 0 6px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#7e7791;">${esc(copy.fallback)}</p>
      <p style="margin:0 0 20px 0;font-family:monospace,monospace;font-size:11px;line-height:1.5;word-break:break-all;"><a href="${url}" style="color:#22d3ee;text-decoration:underline;">${url}</a></p>
      <p style="margin:0 0 6px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#7e7791;">${esc(copy.expiry)}</p>
      <p style="margin:0 0 24px 0;font-family:Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#7e7791;">${esc(copy.ignore)}</p>
    </td></tr>

    <tr><td style="padding:18px 32px 26px 32px;border-top:1px solid rgba(255,255,255,0.08);">
      <p style="margin:0;font-family:Helvetica,Arial,sans-serif;font-size:11px;line-height:1.6;color:#615a73;">
        <a href="${esc(siteUrl)}" style="color:#615a73;text-decoration:none;">gtavicenews.com</a> — ${esc(copy.footerTag)}
      </p>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    copy.heading,
    '',
    copy.body,
    '',
    `${copy.cta}: ${actionUrl}`,
    '',
    copy.expiry,
    copy.ignore,
    '',
    `gtavicenews.com — ${copy.footerTag}`,
  ].join('\n');

  return { html, text };
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function confirmationEmail(locale: Locale, actionUrl: string, siteUrl: string): RenderedEmail {
  const copy = CONFIRM[locale] ?? CONFIRM.en;
  return { subject: copy.subject, ...render(copy, actionUrl, siteUrl) };
}

export function passwordResetEmail(locale: Locale, actionUrl: string, siteUrl: string): RenderedEmail {
  const copy = RECOVERY[locale] ?? RECOVERY.en;
  return { subject: copy.subject, ...render(copy, actionUrl, siteUrl) };
}
