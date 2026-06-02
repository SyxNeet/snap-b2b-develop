export interface SendEmailKlaviyoArgs {
  from: From;
  to: string;
  html: string;
  subject: string;
  shop: string;
}

export interface From {
  name: string;
}
