export const email = "motouomvictoire@gmail.com";
export const phone = "+237 683 443 802";
export const whatsapp = "https://wa.me/237683443802";
export const contact = (reason: string) =>
  "mailto:" + email + "?subject=" + encodeURIComponent("StudySpark · " + reason);
