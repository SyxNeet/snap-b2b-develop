import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import { useJsonViewer } from "~/hooks/use-json-viewer";
import { Button } from "../ui/button";
import React, { useState } from "react";
import { Input } from "../ui/input";

interface Props {
  hasDowngradeYearly: boolean;
  shop: string;
  email: string;
  name: string;
  country: string;
  timezone: string;
  currency: string;
  hasCustomization: boolean;
  hasPricingInstalled: boolean;
  isInstall: boolean;
  installAt: string;
  uninstallAt: string;
  reinstallAt: string;
  subscriptionPlan: string;
  shopifyPlan: string;
  isEnableCopyright: boolean;
  isReviewed: boolean;
  cartTransformId: string;
  storefrontAccessToken: string;
  session: Record<string, any>;
  onCheckedChangeIsReviewed: (state: boolean) => void;
  onCheckedChangeHasCustomization: (state: boolean) => void;
  onCheckedChangeHasPricingInstalled: (state: boolean) => void;
  onEmailChange: (newEmail: string) => void;
  onCheckedChangeHasDowngradeYearly: (state: boolean) => void;
}

const UserInfo = ({
  hasDowngradeYearly,
  shop,
  email,
  name,
  country,
  timezone,
  currency,
  isInstall,
  installAt,
  uninstallAt,
  session,
  reinstallAt,
  subscriptionPlan,
  shopifyPlan,
  isEnableCopyright,
  isReviewed,
  cartTransformId,
  storefrontAccessToken,
  hasCustomization,
  hasPricingInstalled,
  onCheckedChangeIsReviewed,
  onCheckedChangeHasCustomization,
  onCheckedChangeHasPricingInstalled,
  onEmailChange,
  onCheckedChangeHasDowngradeYearly,
}: Props) => {
  const { handleViewJson } = useJsonViewer();
  const [editing, setEditing] = useState(false);
  const [emailValue, setEmailValue] = useState(email);

  React.useEffect(() => {
    setEmailValue(email);
  }, [email]);

  function handleSave() {
    if (emailValue !== email) {
      onEmailChange(emailValue);
    }
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setEmailValue(email);
      setEditing(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Merchant</CardTitle>
        <CardDescription>Merchant information</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Shop</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Timezone</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead>Reviewed</TableHead>
              <TableHead>Allow Downgrade Yearly plan</TableHead>
              <TableHead>Has Customization</TableHead>
              <TableHead>Has Pricing Installed</TableHead>
              <TableHead>Enable Copyright</TableHead>
              <TableHead>Install</TableHead>
              <TableHead>Install At</TableHead>
              <TableHead>Uninstall At</TableHead>
              <TableHead>Reinstall At</TableHead>
              <TableHead>Subscription Plan</TableHead>
              <TableHead>Shopify Plan</TableHead>
              <TableHead>Cart Transform ID</TableHead>
              <TableHead>Storefront Access Token</TableHead>
              <TableHead>Session</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <a href={`https://${shop}`} target="_blank" rel="noreferrer">
                  {shop}
                </a>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2 min-w-[200px]">
                  {editing ? (
                    <>
                      <Input
                        type="email"
                        value={emailValue}
                        onChange={(e) => setEmailValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        autoFocus
                        className="w-[180px] border-primary focus:ring-2 focus:ring-primary/60 transition"
                      />
                      <button
                        className="ml-1 text-green-600 hover:text-green-800 transition p-1 rounded-full border border-green-100 hover:bg-green-50"
                        onClick={handleSave}
                        tabIndex={-1}
                        type="button"
                        aria-label="Lưu"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 5.29a1 1 0 010 1.42l-7.004 7a1 1 0 01-1.414 0l-3.004-3a1 1 0 111.414-1.42l2.297 2.29 6.297-6.29a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                      <button
                        className="ml-1 text-red-500 hover:text-red-700 transition p-1 rounded-full border border-red-100 hover:bg-red-50"
                        onClick={() => {
                          setEmailValue(email);
                          setEditing(false);
                        }}
                        tabIndex={-1}
                        type="button"
                        aria-label="Hủy"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-4 h-4"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </>
                  ) : (
                    <span
                      className="flex items-center gap-1 cursor-pointer group"
                      onClick={() => setEditing(true)}
                      title="Click để chỉnh sửa"
                    >
                      <span className="underline group-hover:text-primary transition">
                        {email}
                      </span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className="w-4 h-4 opacity-60 group-hover:opacity-100 transition"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.862 3.487a2.25 2.25 0 113.182 3.183L7.5 19.213l-4 1 1-4 12.362-12.726z"
                        />
                      </svg>
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>{name}</TableCell>
              <TableCell>{country}</TableCell>
              <TableCell>{timezone}</TableCell>
              <TableCell>{currency}</TableCell>
              <TableCell>
                <Checkbox
                  checked={isReviewed}
                  onCheckedChange={onCheckedChangeIsReviewed}
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={hasDowngradeYearly}
                  onCheckedChange={onCheckedChangeHasDowngradeYearly}
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={hasCustomization}
                  onCheckedChange={onCheckedChangeHasCustomization}
                />
              </TableCell>
              <TableCell>
                <Checkbox
                  checked={hasPricingInstalled}
                  onCheckedChange={onCheckedChangeHasPricingInstalled}
                />
              </TableCell>
              <TableCell>
                <Checkbox checked={isEnableCopyright} />
              </TableCell>
              <TableCell>
                <Checkbox checked={isInstall} />
              </TableCell>
              <TableCell>{new Date(installAt).toLocaleString()}</TableCell>
              <TableCell>
                {uninstallAt ? new Date(uninstallAt).toLocaleString() : ""}
              </TableCell>
              <TableCell>
                {reinstallAt ? new Date(reinstallAt).toLocaleString() : ""}
              </TableCell>
              <TableCell>{subscriptionPlan}</TableCell>
              <TableCell>{shopifyPlan}</TableCell>
              <TableCell>{cartTransformId}</TableCell>
              <TableCell>{storefrontAccessToken}</TableCell>
              <TableCell>
                <Button
                  size="sm"
                  onClick={() =>
                    handleViewJson(session, "Apply for customer with tags")
                  }
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default UserInfo;
