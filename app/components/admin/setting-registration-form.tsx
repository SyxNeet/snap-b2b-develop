import { useJsonViewer } from "~/hooks/use-json-viewer";
import type { Form } from "~/utils/interfaces/registration";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

interface Props {
  listRegistrationForm: Form[];
}

const SettingRegistrationForm = (props: Props) => {
  const convertedData = props.listRegistrationForm.map((item) => {
    return {
      ...item,
      rules: item.rules.map(({ targetQuestionId, conditions, ...rule }) => {
        return {
          ...rule,
          targetQuestion: item.questions.find(
            (question) => question.id === targetQuestionId,
          ),
          conditions: conditions.map(({ questionId, operator, value }) => {
            return {
              targetQuestion: item.questions.find(
                (question) => question.id === questionId,
              ),
              operator,
              value,
            };
          }),
        };
      }),
    };
  });

  const { handleViewJson } = useJsonViewer();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Setting Registration Form</CardTitle>
        <CardDescription>List setting registration form.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Form name</TableHead>
              <TableHead>CTA Button</TableHead>
              <TableHead>Handle</TableHead>
              <TableHead>Approval</TableHead>
              <TableHead>Exempt Tax</TableHead>
              <TableHead>Submit message</TableHead>
              <TableHead>Auto tag</TableHead>
              <TableHead>Add tag to approved customers</TableHead>
              <TableHead>Questions</TableHead>
              <TableHead>Rules</TableHead>
              <TableHead>Page ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {convertedData.map((item) => (
              <TableRow key={item.id}>
                <TableCell style={{ fontWeight: "500" }}>
                  {item.title}
                </TableCell>
                <TableCell>
                  <Badge variant={item.status ? "default" : "destructive"}>
                    {item.status ? "Enable" : "Disable"}
                  </Badge>
                </TableCell>
                <TableCell>{item.formName}</TableCell>
                <TableCell>{item.ctaButton}</TableCell>
                <TableCell>{item.handle}</TableCell>
                <TableCell>{item.approval}</TableCell>
                <TableCell>
                  <Checkbox checked={item.exemptTax === "yes" ? true : false} />
                </TableCell>
                <TableCell>
                  {item.submitMessage ? item.submitMessage : "N/A"}
                </TableCell>
                <TableCell>
                  <Checkbox checked={item.autoTag} />
                </TableCell>
                <TableCell>{item.customerTag}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    style={{ background: "#9E64DD" }}
                    onClick={() => handleViewJson(item.questions, "Questions")}
                  >
                    View
                  </Button>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    style={{ background: "#9E64DD" }}
                    onClick={() => handleViewJson(item.rules, "Rules")}
                  >
                    View
                  </Button>
                </TableCell>
                <TableCell>{item.pageId}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default SettingRegistrationForm;
