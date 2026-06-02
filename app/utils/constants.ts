export const TELEGRAM_CHANNEL_ID = "-1001736405593";
export const TELEGRAM_APP_INSTALL_MESSAGE =
  "🚀 Merchant installed SnapB2B: {{shop}} 🚀";
export const TELEGRAM_APP_UNINSTALL_MESSAGE =
  "👋 Merchant uninstalled SnapB2B: {{shop}} 👋";
export const SAVE_BAR_ID = "snap-b2b-save-bar";

// Error message
export const DUPLICATE_NAME_ERROR =
  "There is price rule with this name already";

export const DefaultB2bEmails = [
  {
    type: "B1",
    subject: "New B2B customers registered",
    to: [],
    cc: [],
    body: `<p>New B2B registration for your store</p><p>{email} has signed up for a B2B account in your store. Please go to Snap B2B to see and approve the request.</p><p>A new account has been registered with the following information</p><ul><li>First name: {first_name}</li><li>Last name: {last_name}</li><li>Email: {email}</li></ul>`,
  },
  {
    type: "B2",
    subject: "B2B Registration submission",
    to: [],
    cc: [],
    body: `<p>Dear <strong>{first_name}</strong>,</p><p>Thank you for signing up to be our B2B customer.</p><p>We have received your submission and will get back to you with the result soon. Here are your submitted information:</p><ul><li>First name: {first_name}</li><li>Last name: {last_name}</li><li>Email: {email}</li></ul><p>Thank you for trusting our brand,&nbsp;</p>`,
  },

  {
    type: "B3",
    subject: "B2B customer account approved",
    to: [],
    cc: [],
    body: `<p>Dear <strong>{first_name}</strong>,</p><p>Your customer account for {store_name} has been created.</p><p>Start shopping in bulk and activate your account by visiting this <a href="replace_shop_url_here" rel="noopener noreferrer" target="_blank">link</a></p><p>If you have any questions, contact us at {store_email}.</p><p>Best regards,</p>`,
  },
  {
    type: "B4",
    subject: "B2B customer account rejected",
    to: [],
    cc: [],
    body: `<p>Dear <strong>{first_name}</strong>,</p><p>Your customer account for {store_name} has been rejected by the shop owner.</p><p>If you have any questions, contact us at {store_email}.</p><p><a href="replace_shop_url_here" rel="noopener noreferrer" target="_blank">Visit our store</a></p><p><br></p><p>Best regards,</p>`,
  },
];

export const ClarityProjectId = "p9ode026ab";

// Optional - Additional account (New/Test Account) - Check Quota & Priority
export const MAIL_USER_1 = "apps@wizzcommerce.io";
export const MAIL_APP_PASSWORD_1 = "JQHBPbAcdX";
export const MAIL_USER_2 = "notification@wizzcommerce.net";
export const MAIL_APP_PASSWORD_2 = "Gsr7tqHkD38wMKu9ZWAvVC";

export const SYSTEM_DEFAULT_FORM_HANDLE = "system-default-import-form";

export const DEFAULT_IMPORT_QUESTIONS = [
  {
    id: 1,
    type: "textResponse",
    config: { label: "First Name", saveAs: "firstName", required: false },
  },
  {
    id: 2,
    type: "textResponse",
    config: { label: "Last Name", saveAs: "lastName", required: false },
  },
  {
    id: 3,
    type: "textResponse",
    config: { label: "Email", saveAs: "email", required: true },
  },
  {
    id: 4,
    type: "textResponse",
    config: { label: "Phone", saveAs: "phoneNumber", required: false },
  },
  {
    id: 5,
    type: "textResponse",
    config: { label: "Password", saveAs: "password", required: false },
  },
  {
    id: 6,
    type: "textResponse",
    config: { label: "Company", saveAs: "company", required: false },
  },
  {
    id: 7,
    type: "textResponse",
    config: { label: "Address", saveAs: "address", required: false },
  },
  {
    id: 8,
    type: "textResponse",
    config: { label: "City", saveAs: "city", required: false },
  },
  {
    id: 9,
    type: "textResponse",
    config: { label: "Zip Code", saveAs: "postalCode", required: false },
  },
  {
    id: 10,
    type: "dropdown",
    config: {
      label: "Country",
      saveAs: "country",
      dropType: "country",
      required: false,
    },
  },
  {
    id: 11,
    type: "textResponse",
    config: { label: "Note", saveAs: "note", required: false },
  },
];

