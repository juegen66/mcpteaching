import { Resend } from 'resend';

const resend = new Resend('re_aZpfrUDe_EUNbNbhyLZas5YtQxrWzVD1R');

resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'pote9574@gmail.com',
  subject: 'Hello World',
  html: '<p>Congrats on sending your <strong>first email</strong>!</p>'
});