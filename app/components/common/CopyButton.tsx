import { Button } from "@shopify/polaris";
import * as React from "react";
import { ClipboardIcon, StatusActiveIcon } from "@shopify/polaris-icons";

type Props = {
  code: string;
};
function CopyButton({ code }: Props) {
  const [isCopied, setIsCopied] = React.useState(false);
  const [animate, setAnimate] = React.useState(false);
  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(code).catch((e) => {
      // Create a temporary text area element
      const textArea = document.createElement("textarea");

      // Set the text area's value to the text you want to copy
      textArea.value = text;

      // Append the text area to the document's body (it needs to be in the document to be selected)
      document.body.appendChild(textArea);

      // Select the text within the text area
      textArea.select();

      // Execute the copy command
      document.execCommand("copy");

      // Remove the text area from the document
      document.body.removeChild(textArea);
    });
  }

  return (
    // <Tooltip title={isCopied ? "Copied" : "Copy code"} placement="top">
    <div
      onClick={() => {
        setIsCopied(true);
        setAnimate(true);
        setTimeout(() => setAnimate(false), 200);
        setTimeout(() => setIsCopied(false), 1500);
        copyToClipboard(code);
      }}
      className={`inline-flex ${animate && "animate-ping"} cursor-pointer`}
    >
      <Button
        size="large"
        icon={isCopied ? StatusActiveIcon : ClipboardIcon}
        variant="tertiary"
      />
    </div>
    // </Tooltip>
  );
}

export default CopyButton;
