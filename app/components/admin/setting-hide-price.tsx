import { useJsonViewer } from "~/hooks/use-json-viewer";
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

interface JsonToTableProps {
  json: any;
  title: string;
  description: string;
}

const JsonToTable = ({ json, title, description }: JsonToTableProps) => {
  const { handleViewJson } = useJsonViewer();

  function renderValue(value: any) {
    if (typeof value === "object" && value !== null) {
      return (
        <Button
          size="sm"
          onClick={() => handleViewJson(value, "Hide Price Setting JSON")}
        >
          View
        </Button>
      );
    }
    return value;
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              {Object.keys(json).map((key) => (
                <TableHead key={key}>
                  {convertJsonKeyToTableHead(key)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              {Object.values(json).map((value, index) => (
                <TableCell key={index}>{renderValue(value)}</TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

function convertJsonKeyToTableHead(key: string) {
  // Split camelCase and join with spaces
  let result = key
    .replace(/([A-Z])/g, " $1") // Add space before capital letters
    .replace(/^./, (str) => str.toUpperCase()) // Capitalize first letter
    .trim(); // Remove any leading/trailing spaces

  return result;
}

export default JsonToTable;
