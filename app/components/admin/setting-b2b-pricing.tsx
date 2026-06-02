import { useJsonViewer } from "~/hooks/use-json-viewer";
import { type B2BPricing } from "~/utils/interfaces/setting-b2b-pricing";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import Papa from "papaparse";
import fileSaver from "file-saver";

interface Props {
  listB2BPricing: B2BPricing[];
}

const SettingB2BPricing = (props: Props) => {
  const { handleViewJson } = useJsonViewer();

  const handleExportToCSV = (data: any) => {
    const csvData = data.flatMap((product) =>
      product.variants.map((variant) => ({
        ID: product.id,
        Title: product.title,
        Image: product.images[0]?.originalSrc || "",
        Variant_ID: variant.id,
        Variant_Title: variant.title,
        Price: variant.price,
        New_Price: variant.newPrice,
        Inventory: variant.inventoryQuantity,
        Total_Inventory: product.totalInventory,
      })),
    );

    const csv = Papa.unparse(csvData);

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    fileSaver.saveAs(blob, "price-list.csv");
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Setting B2B Pricing</CardTitle>
        <CardDescription>List setting of B2B pricing</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Apply To Customer</TableHead>
              <TableHead>Apply To Market</TableHead>
              <TableHead>Pricing Type</TableHead>
              <TableHead>Pricing Setting</TableHead>
              <TableHead>Apply To</TableHead>
              <TableHead>Price Display</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {props.listB2BPricing.map((b2bPricing) => (
              <TableRow key={b2bPricing.id}>
                <TableCell style={{ fontWeight: "500" }}>
                  {b2bPricing.name}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={b2bPricing.status ? "default" : "destructive"}
                  >
                    {b2bPricing.status ? "Enable" : "Disable"}
                  </Badge>
                </TableCell>
                <TableCell>{b2bPricing.priority}</TableCell>
                <TableCell>
                  {b2bPricing.applyCustomerType === "CUSTOMER_TAGS" ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        handleViewJson(
                          b2bPricing.applyCustomerValue,
                          "Apply for customer with tags",
                        )
                      }
                    >
                      View
                    </Button>
                  ) : (
                    b2bPricing.applyCustomerType
                  )}
                </TableCell>
                <TableCell>
                  {b2bPricing.applyMarketsType === "SPECIFIC_MARKETS" ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        handleViewJson(
                          b2bPricing.applyMarketsValue,
                          "Apply for markets",
                        )
                      }
                    >
                      View
                    </Button>
                  ) : (
                    b2bPricing.applyMarketsType
                  )}
                </TableCell>
                <TableCell>{b2bPricing.b2bPricingType}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      onClick={() =>
                        handleViewJson(
                          b2bPricing.b2bPricingSetting,
                          b2bPricing.b2bPricingType === "PRICE_RULE"
                            ? "B2B Pricing Setting"
                            : "List product apply for B2B pricing",
                        )
                      }
                    >
                      View
                    </Button>
                    {b2bPricing.b2bPricingType !== "PRICE_RULE" && (
                      <Button
                        size="sm"
                        onClick={() => {
                          handleExportToCSV(b2bPricing.b2bPricingSetting);
                        }}
                      >
                        Export to CSV
                      </Button>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  {b2bPricing.b2bPricingType === "PRICE_LIST" ? (
                    ""
                  ) : b2bPricing.applyProductType === "SPECIFIC_PRODUCTS" ||
                    b2bPricing.applyProductType === "SPECIFIC_COLLECTIONS" ? (
                    <Button
                      size="sm"
                      onClick={() =>
                        handleViewJson(
                          b2bPricing.applyProductValue,
                          b2bPricing.applyProductType === "SPECIFIC_PRODUCTS"
                            ? "Apply for products"
                            : "Apply for collections",
                        )
                      }
                    >
                      View
                    </Button>
                  ) : (
                    b2bPricing.applyProductType
                  )}
                </TableCell>

                <TableCell>{b2bPricing.priceDisplayType}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default SettingB2BPricing;
