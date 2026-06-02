import { useJsonViewer } from "~/hooks/use-json-viewer";
import { type QuickOrderForm } from "~/utils/interfaces/quick-order-form";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { useSubmit } from "@remix-run/react";
interface Props {
  settingQuickOrderForm: QuickOrderForm;
}

const SettingQuickOrderForm = (props: Props) => {
  const { handleViewJson } = useJsonViewer();
  const settingQuickOrderForm = props.settingQuickOrderForm;
  const submit = useSubmit();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Setting Quick Order Form</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Apply products</TableHead>
              <TableHead>Product per page</TableHead>
              <TableHead>Quantity rule</TableHead>
              <TableHead>Total order value limit</TableHead>
              <TableHead>Apply to customer segments</TableHead>
              <TableHead>Display table column</TableHead>
              <TableHead>Config checkout button</TableHead>
              <TableHead>Config add to cart button</TableHead>
              <TableHead>Config choose variant button</TableHead>
              <TableHead>Translation</TableHead>
              <TableHead>Page ID</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell style={{ fontWeight: "500" }}>
                {settingQuickOrderForm.title}
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    settingQuickOrderForm.status ? "default" : "destructive"
                  }
                >
                  {settingQuickOrderForm.status ? "Enable" : "Disable"}
                </Badge>
              </TableCell>
              <TableCell>
                {settingQuickOrderForm.applyProductType === "ALL_PRODUCTS" ? (
                  "ALL_PRODUCTS"
                ) : (
                  <Button
                    size="sm"
                    style={{ background: "#9E64DD" }}
                    onClick={() =>
                      handleViewJson(
                        settingQuickOrderForm.applyProductValue,
                        settingQuickOrderForm.applyProductType ===
                          "SPECIFIC_COLLECTIONS"
                          ? "Apply for collections"
                          : "Apply for products",
                      )
                    }
                  >
                    View
                  </Button>
                )}
              </TableCell>
              <TableCell>{settingQuickOrderForm.productsPerPage}</TableCell>
              <TableCell title="Quantity rule">
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.quantityRule,
                      "Set up condition rule for quick order form",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell title="Total order value limit">
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.orderValueRule,
                      "Total order value limit",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell title="Apply to customer segments">
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.applyToSegments,
                      "Apply to customer segments",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.displayedElements,
                      "Display table column",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.configCheckoutBtn,
                      "Config checkout button",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.configAddToCartBtn,
                      "Config add to cart button",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.configChooseVariantBtn,
                      "Config choose variant button",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "#9E64DD" }}
                  onClick={() =>
                    handleViewJson(
                      settingQuickOrderForm.translations,
                      "Translation",
                    )
                  }
                >
                  View
                </Button>
              </TableCell>
              <TableCell>{settingQuickOrderForm.pageId}</TableCell>
              <TableCell>
                <Button
                  size="sm"
                  style={{ background: "red" }}
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this item?")) {
                      submit(
                        {
                          _action: "deleteQuickOrderForm",
                          data: {
                            id: settingQuickOrderForm.id,
                          },
                        },
                        {
                          method: "post",
                          encType: "application/json",
                        },
                      );
                    }
                  }}
                >
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default SettingQuickOrderForm;
