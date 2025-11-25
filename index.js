/**
 * 简单的Resend发送邮件示例脚本
 * 使用Resend SDK向指定邮箱发送一封欢迎邮件
 */
import { Resend } from 'resend';

const resend = new Resend('re_aZpfrUDe_EUNbNbhyLZas5YtQxrWzVD1R');

// 通过Resend API发送邮件
resend.emails.send({
  from: 'onboarding@resend.dev',
  to: 'pote9574@gmail.com',
  subject: 'Hello World',
  html: '<p>Congrats on sending your <strong>first email</strong>!</p>'
});
