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
import { Badge } from "../ui/badge";
import { type ISubscription } from "~/utils/interfaces/subscription";

interface Props {
  subscriptions: ISubscription[];
}

export default function SettingSubscription({ subscriptions }: Props) {
  const activeSubscriptions = subscriptions.filter(
    (subscription) => subscription.status === "ACTIVE"
  );

  if (activeSubscriptions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Subscription Information</CardTitle>
          <CardDescription>Active subscription details for this merchant</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No active subscriptions found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription Information</CardTitle>
        <CardDescription>
          Active subscription details for this merchant ({activeSubscriptions.length} active)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Test Mode</TableHead>
              <TableHead>Trial Days</TableHead>
              <TableHead>Current Period End</TableHead>
              <TableHead>Created At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeSubscriptions.map((subscription) => (
              <TableRow key={subscription.id}>
                <TableCell className="font-mono text-xs">
                  {subscription.id}
                </TableCell>
                <TableCell className="font-medium">
                  {subscription.name}
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={subscription.status === "ACTIVE" ? "default" : "secondary"}
                    className="bg-green-100 text-green-800 hover:bg-green-200"
                  >
                    {subscription.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={subscription.test ? "destructive" : "outline"}>
                    {subscription.test ? "Test" : "Live"}
                  </Badge>
                </TableCell>
                <TableCell>{subscription.trialDays} days</TableCell>
                <TableCell>
                  {subscription.currentPeriodEnd
                    ? new Date(subscription.currentPeriodEnd).toLocaleString("vi-VN", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}
                </TableCell>
                <TableCell>
                  {new Date(subscription.createdAt).toLocaleString("vi-VN", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
} 