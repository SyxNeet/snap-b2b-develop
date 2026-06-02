export const sendMessageToLarkSuite = async (text: string) => {
  const url = `https://open.larksuite.com/open-apis/bot/v2/hook/f465b3da-b56f-437e-be5a-1fde8229a34a`;

  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      msg_type: "text",
      content: {
        text,
      },
    }),
  });
};

export function formatColumnText(data: (string | number)[]) {
  return data.map((item) => item.toString()).join("\n"); // Mỗi giá trị trên 1 dòng
}

export function getMetricsColumn(...params: (string | number)[]) {
  return [...params];
}
