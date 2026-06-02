import SyntaxHighlighter from "react-syntax-highlighter";
import { ClientOnly } from "remix-utils/client-only";
import CopyButton from "./CopyButton";

type Props = {
  code: string;
  language: string;
  style: any;
};
export default function CodeBlock({ code, style, language }: Props) {
  return (
    <div className="relative ">
      <CopyButton code={code} />
      <ClientOnly fallback={null}>
        {() => (
          <SyntaxHighlighter
            language={language}
            style={style}
            // wrapLines={true}
            wrapLongLines={true}
            // showLineNumbers={true}
            showInlineLineNumbers={false}
            customStyle={{
              border: "1px solid #c3c3c3",
              borderRadius: "5px",
            }}
            showLineNumbers
          >
            {code}
          </SyntaxHighlighter>
        )}
      </ClientOnly>
    </div>
  );
}
