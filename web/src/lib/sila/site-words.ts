import type { Tri } from "../i18n";

// What the public site's own pages say from data (app/page.tsx, app/contact): in Russian too where the site is (the
// owner, 2 November).

const t = (en: string, ru: string): Tri => ({ en, ru });

export const learnMoreWords = (title: string): Tri => t(`Learn more: ${title}`, `Подробнее: ${title}`);
export const mailAppWords = (email: string): Tri => t(`Your e-mail app should now be open with the message. If it didn't open, write to ${email}.`, `Сейчас должна открыться ваша почтовая программа с сообщением. Если она не открылась, напишите на ${email}.`);
