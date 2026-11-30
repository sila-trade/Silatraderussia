import type { Tri } from "../i18n";

// What the public site's own pages say from data (app/page.tsx, app/contact): in Russian too where the site is (the
// owner, 2 November).

const t = (en: string, ru: string): Tri => ({ en, ru });

export const learnMoreWords = (title: string): Tri => t(`Learn more: ${title}`, `Подробнее: ${title}`);
export const mailAppWords = (email: string): Tri => t(`Your e-mail app should now be open with the message. If it didn't open, write to ${email}.`, `Должна открыться ваша почтовая программа с готовым письмом. Если этого не произошло, напишите на ${email}.`);
