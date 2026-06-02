const botToken = "6325076308:AAG2D61gL3tdQhHb378ZYhnOzWwO0x6bG-Y";

export const sendMessageToTelegram = (chatId: string, text: string) => {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      chat_id: chatId,
      text: text,
    }),
  }).catch((error) => {
    console.error("Error sending message to Telegram:", error);
  });
};
