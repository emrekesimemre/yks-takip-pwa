export const supportEmail = "mentorapp.destek@gmail.com";

const phone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim().replace(/^\+/, "");
export const supportWhatsApp = phone && /^[1-9]\d{6,14}$/.test(phone)
  ? `https://wa.me/${phone}`
  : null;
