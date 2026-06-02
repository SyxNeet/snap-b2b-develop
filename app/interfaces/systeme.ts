export interface ISystemEContacts {
  items: IContactItem[];
  hasMore: boolean;
}

export interface IContactItem {
  id: number;
  email: string;
  registeredAt: string;
  locale: string;
  sourceURL: string;
  unsubscribed: boolean;
  bounced: boolean;
  needsConfirmation: boolean;
  fields: Field[];
  tags: Tag[];
}

interface Tag {
  id: number;
  name: string;
}

interface Field {
  fieldName: string;
  slug: string;
  value: string;
}
