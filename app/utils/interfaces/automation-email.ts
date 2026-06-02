export type B2bEmailType = "B1" | "B2" | "B3" | "B4";
// b1: New B2B customers registered
// b2: B2B Registration submission
// b3: B2B customer account approved
// b4: B2B customer account rejected

export interface B2bEmail {
  id: Number;
  shop: string;
  type: B2bEmailType;
  status: boolean;
  subject: string;
  body: string;
  to: string[];
  cc: string[];
}
